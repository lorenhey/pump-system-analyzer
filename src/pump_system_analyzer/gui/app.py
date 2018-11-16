"""Interfaz local en Streamlit para pump-system-analyzer. / Local Streamlit interface for pump-system-analyzer."""

import streamlit as st
import pandas as pd
import numpy as np
import plotly.graph_objects as go
from pathlib import Path

from pump_system_analyzer.core.fluid import Water
from pump_system_analyzer.core.curve import Curve, CurveData
from pump_system_analyzer.core.pump import Pump, PumpMetadata
from pump_system_analyzer.core.system import HydraulicSystem
from pump_system_analyzer.core.solver import Solver

st.set_page_config(
    page_title="pump-system-analyzer — Análisis hidráulico / Hydraulic Analysis",
    layout="wide",
)

lang = st.sidebar.radio("Idioma / Language", ["ES", "EN"], index=0, horizontal=True)
is_en = lang == "EN"

TEXT = {
    "title": "Pump System Analyzer" if is_en else "pump-system-analyzer — Análisis de sistemas de bombeo",
    "subtitle": (
        "Analyze, compare, and optimize pump systems with traceable calculations."
        if is_en
        else "Analice, compare y optimice sistemas de bombeo con cálculos trazables."
    ),
    "config": "Configuration" if is_en else "Configuración",
    "fluid": "Fluid" if is_en else "Fluido",
    "temp": "Temperature (°C)" if is_en else "Temperatura (°C)",
    "density": "Density" if is_en else "Densidad",
    "viscosity": "Viscosity" if is_en else "Viscosidad",
    "vapor_press": "Vapor Pressure" if is_en else "Presión de vapor",
    "system": "System" if is_en else "Sistema",
    "static_head": "Static Head (m)" if is_en else "Altura estática (m)",
    "k_loss": "System Resistance K" if is_en else "Resistencia del sistema K",
    "pump_op": "Pump Operation" if is_en else "Operación de la bomba",
    "vfd_freq": "VFD Frequency (Hz)" if is_en else "Frecuencia VFD (Hz)",
    "op_flow": "Operating Flow" if is_en else "Caudal operativo",
    "op_head": "Operating Head" if is_en else "Altura operativa",
    "eff": "Efficiency" if is_en else "Rendimiento",
    "shaft_power": "Shaft Power" if is_en else "Potencia al eje",
    "perf_curves": "Performance Curves" if is_en else "Curvas características",
    "base_curve": "Base Curve (50 Hz)" if is_en else "Curva base (50 Hz)",
    "pump_hq": "Pump H-Q" if is_en else "Bomba H-Q",
    "extrap_warn": (
        "Plotting hit extrapolation limit for pump curve."
        if is_en
        else "El trazado alcanzó el límite de extrapolación de la curva de la bomba."
    ),
    "sys_curve": "System Curve" if is_en else "Curva del sistema",
    "op_point": "Operating Point" if is_en else "Punto operativo",
    "flow_axis": "Flow Rate (m³/h)" if is_en else "Caudal (m³/h)",
    "head_axis": "Head (m)" if is_en else "Altura (m)",
    "power": "Power" if is_en else "Potencia",
    "power_axis": "Power (kW)" if is_en else "Potencia (kW)",
    "eff_axis": "Efficiency (%)" if is_en else "Rendimiento (%)",
    "flow_short": "Flow (m³/h)" if is_en else "Caudal (m³/h)",
    "err_prefix": "Error in analysis" if is_en else "Error en el análisis",
}

st.title(TEXT["title"])
st.markdown(TEXT["subtitle"])

# --- Sidebar Configuration ---
st.sidebar.header(TEXT["config"])

# 1. Fluid
st.sidebar.subheader(TEXT["fluid"])
temp_c = st.sidebar.slider(TEXT["temp"], min_value=0.0, max_value=100.0, value=20.0, step=1.0)
fluid = Water(temp_c)
st.sidebar.caption(f"{TEXT['density']}: {fluid.density:.1f} kg/m³")
st.sidebar.caption(f"{TEXT['viscosity']}: {fluid.viscosity:.2e} Pa·s")
st.sidebar.caption(f"{TEXT['vapor_press']}: {fluid.vapor_pressure:.0f} Pa")

# 2. System
st.sidebar.subheader(TEXT["system"])
static_head = st.sidebar.number_input(TEXT["static_head"], value=15.0, step=1.0)
k_loss = st.sidebar.number_input(TEXT["k_loss"], value=0.002, format="%.5f", step=0.0001)
sys = HydraulicSystem(static_head=static_head)
sys.k_system = k_loss

# 3. Pump (Demo for now)
st.sidebar.subheader(TEXT["pump_op"])
speed_freq = st.sidebar.slider(TEXT["vfd_freq"], min_value=20.0, max_value=60.0, value=50.0, step=1.0)
nominal_freq = 50.0

# Base Pump
base_pump = Pump(
    h_curve=Curve(CurveData(x=[0, 20, 40, 60, 80, 100, 120], y=[45, 44, 42, 38, 32, 23, 10]), name="Catalog Head"),
    eff_curve=Curve(CurveData(x=[0, 20, 40, 60, 80, 100, 120], y=[0, 30, 55, 70, 78, 75, 50]), name="Efficiency"),
    power_curve=Curve(CurveData(x=[0, 20, 40, 60, 80, 100, 120], y=[4.0, 5.0, 6.2, 7.5, 8.5, 9.1, 9.0]), name="Power"),
    npshr_curve=Curve(CurveData(x=[0, 20, 40, 60, 80, 100, 120], y=[1.5, 1.5, 1.8, 2.5, 3.8, 5.5, 8.0]), name="NPSHr"),
    metadata=PumpMetadata(speed_rpm=1450, manufacturer="Demo Pumps")
)

# Apply Affinity Laws if speed changed
speed_ratio = speed_freq / nominal_freq
current_speed = base_pump.metadata.speed_rpm * speed_ratio
pump = base_pump.get_affinity_pump(current_speed)

# --- Analysis ---
try:
    op = Solver.solve(pump, sys, fluid)

    col1, col2, col3, col4 = st.columns(4)
    col1.metric(TEXT["op_flow"], f"{op.q:.1f} m³/h")
    col2.metric(TEXT["op_head"], f"{op.h:.1f} m")
    if op.eff:
        col3.metric(TEXT["eff"], f"{op.eff:.1f} %")
    if op.power_shaft:
        col4.metric(TEXT["shaft_power"], f"{op.power_shaft:.1f} kW")

    # --- Plotting ---
    st.subheader(TEXT["perf_curves"])

    q_plot = np.linspace(0, pump.h_curve.x_max * 1.1, 200)

    fig = go.Figure()

    # Base Curve (for reference if speed changed)
    if speed_ratio != 1.0:
        fig.add_trace(go.Scatter(x=base_pump.h_curve.raw_data.x, y=base_pump.h_curve.raw_data.y,
                                 mode='lines', line=dict(dash='dot', color='gray'), name=TEXT["base_curve"]))

    # Actual Pump Curve
    try:
        h_vals = pump.h_curve(q_plot)
        fig.add_trace(go.Scatter(x=q_plot, y=h_vals, mode='lines', line=dict(color='blue', width=3), name=f"{TEXT['pump_hq']} ({speed_freq} Hz)"))
    except ValueError:
        st.warning(TEXT["extrap_warn"])

    # System Curve
    sys_h = sys(q_plot)
    fig.add_trace(go.Scatter(x=q_plot, y=sys_h, mode='lines', line=dict(color='orange', width=2), name=TEXT["sys_curve"]))

    # Operating Point
    fig.add_trace(go.Scatter(x=[op.q], y=[op.h], mode='markers', marker=dict(color='red', size=12, symbol='x'), name=TEXT["op_point"]))

    fig.update_layout(
        xaxis_title=TEXT["flow_axis"],
        yaxis_title=TEXT["head_axis"],
        hovermode="x unified",
        template="plotly_white",
        height=600
    )

    st.plotly_chart(fig, use_container_width=True)

    # Secondary plots: Power and Efficiency
    col_p, col_e = st.columns(2)
    with col_p:
        st.subheader(TEXT["power"])
        fig_p = go.Figure()
        if pump.power_curve:
            p_vals = pump.power_curve(q_plot)
            fig_p.add_trace(go.Scatter(x=q_plot, y=p_vals, mode='lines', line=dict(color='green'), name=TEXT["shaft_power"]))
            if op.power_shaft:
                fig_p.add_trace(go.Scatter(x=[op.q], y=[op.power_shaft], mode='markers', marker=dict(color='red', size=10), name=TEXT["op_point"]))
        fig_p.update_layout(xaxis_title=TEXT["flow_short"], yaxis_title=TEXT["power_axis"], template="plotly_white")
        st.plotly_chart(fig_p, use_container_width=True)

    with col_e:
        st.subheader(TEXT["eff"])
        fig_e = go.Figure()
        if pump.eff_curve:
            e_vals = pump.eff_curve(q_plot)
            fig_e.add_trace(go.Scatter(x=q_plot, y=e_vals, mode='lines', line=dict(color='purple'), name=TEXT["eff"]))
            if op.eff:
                fig_e.add_trace(go.Scatter(x=[op.q], y=[op.eff], mode='markers', marker=dict(color='red', size=10), name=TEXT["op_point"]))
        fig_e.update_layout(xaxis_title=TEXT["flow_short"], yaxis_title=TEXT["eff_axis"], template="plotly_white")
        st.plotly_chart(fig_e, use_container_width=True)

except Exception as e:
    st.error(f"{TEXT['err_prefix']}: {e}")
