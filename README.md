# pump-system-analyzer

[![GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-Live-black)](https://lorenhey.github.io/pump-system-analyzer/)
[![License: CC0-1.0](https://img.shields.io/badge/License-CC0%201.0-lightgrey.svg)](https://creativecommons.org/publicdomain/zero/1.0/)

Herramienta de ingeniería hidráulica para analizar sistemas de bombeo centrífugo a partir de la interacción entre bomba e instalación:

$$H_{\text{bomba}}(Q) = H_{\text{sistema}}(Q)$$

**Aplicación web estática (100 % local, sin dependencias externas):** [https://lorenhey.github.io/pump-system-analyzer/](https://lorenhey.github.io/pump-system-analyzer/)

---

## Alcance y componentes

El repositorio incluye dos componentes complementarios que comparten el mismo modelo físico:

1. **Aplicación web estática (`index.html`, `css/style.css`, `js/pump-engine.js`, `js/charts.js`, `js/app.js`):**
   - Hoja de cálculo interactiva ejecutada íntegramente en el navegador sin librerías ni CDNs externos.
   - Gráficos vectoriales SVG generados localmente para $H(Q)$ vs. $H_{\text{sistema}}(Q)$, rendimiento $\eta(Q)$ y $\text{NPSH}_a(Q)$ vs. $\text{NPSH}_r(Q)$, distinguiendo los puntos originales del catálogo de la curva interpolada PCHIP.
   - Selector de tema visual **Sistema / Oscuro / Claro** (blanco y negro clásicos, predeterminado según preferencia del sistema operativo) e impresión limpia de ficha técnica.
   - Edición tabular de puntos de catálogo, variación por VFD, recorte de impulsor, arreglos en paralelo/serie, propiedades termofísicas del agua (0 °C–130 °C), desglose término a término de $\text{NPSH}_a$, detección de región POR/AOR respecto al BEP, advertencia explícita ante extrapolación y exportación a JSON/CSV.

2. **Paquete Python (`src/pump_system_analyzer/`):**
   - Motor de cálculo en Python (`Pump`, `Curve`, `HydraulicSystem`, `Solver`, `NPSHAnalysis`, válvulas de control $K_v/C_v$, corrección por viscosidad, degradación y análisis energético).
   - Interfaz de línea de comandos (`pump-system`) e interfaz Streamlit opcional (`pip install -e .[gui]`).

---

## Modelo físico implementado

- **Interpolación de curvas:** PCHIP monótona (Fritsch–Carlson) para $H(Q)$, $\eta(Q)$ y $\text{NPSH}_r(Q)$, evitando oscilaciones espurias de polinomios de alto grado.
- **Pérdidas en cañerías:** ecuación de Darcy–Weisbach con factor de fricción $f = 64/\text{Re}$ en régimen laminar ($\text{Re} < 2300$) y aproximación explícita de Swamee–Jain a Colebrook–White en régimen turbulento, más pérdidas localizadas $\sum K \cdot v^2 / (2g)$.
- **Punto de operación:** resolución numérica de $H_{\text{bomba}}(Q) - H_{\text{sistema}}(Q) = 0$ (bisección en JS; Brent en Python), informando ausencia de flujo cuando la altura a cierre no supera la altura estática.
- **Cavitación y NPSH:** cálculo explícito término a término de
  $$\text{NPSH}_a = \frac{P_{\text{suct,abs}} - P_v(T)}{\rho \cdot g} + (Z_s - Z_p) - h_{f,\text{succión}}(Q)$$
  con evaluación orientativa de margen absoluto y relación $\text{NPSH}_a / \text{NPSH}_r$ tomando como referencia ANSI/HI 9.6.1 y API 610.
- **Leyes de afinidad:** escalamiento de caudal, altura, potencia y $\text{NPSH}_r$ para variador de frecuencia (VFD) y recorte de impulsor, con aviso sobre el rango de validez de la aproximación.
- **Evaluación energética:** potencia hidráulica, potencia al eje, potencia eléctrica absorbida, consumo específico ($\text{kWh/m}^3$) y costo energético anual (OPEX).

Los casos de ejemplo incluidos en la interfaz web utilizan **curvas sintéticas** y no reproducen hojas de datos propietarias de fabricantes.

---

## Validación y pruebas

```bash
# Pruebas del motor JavaScript
node tests/test_engine.js

# Pruebas del paquete Python
pytest
```

---

## Licencia y dominio público (CC0 1.0 Universal)

- **Obra original del repositorio:** todo el código fuente propio (Python, JavaScript, HTML, CSS y gráficos SVG), pruebas, casos sintéticos y documentación se dedican al **Dominio Público bajo [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/)**. El texto legal íntegro figura en [LICENSE](LICENSE).
- **Activos de terceros en la web estática:** ninguno. La aplicación web no carga scripts, hojas de estilo, fuentes ni íconos externos.
- **Dependencias externas del paquete Python:** las bibliotecas declaradas en [pyproject.toml](pyproject.toml) (`numpy`, `scipy`, `pandas`, `plotly`, `pyyaml`, `pydantic`, `typer`, `rich`, `pint`, `Jinja2`, `streamlit`, herramientas de desarrollo y `hatchling`) se instalan externamente mediante gestores de paquetes y **conservan sus licencias originales**.

Autor: **Lorenzo Perez** ([@lorenhey](https://github.com/lorenhey)).
