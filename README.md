# pump-system-analyzer

[Español](#español) · [English](#english)

---

## Español

Herramienta para el análisis hidráulico de sistemas de bombeo centrífugo.

Calcula el punto de operación a partir de la intersección entre la curva de la bomba y la curva de la instalación, junto con pérdidas de carga, verificación de NPSH, leyes de afinidad, arreglos en serie o paralelo y consumo energético.

### Requisitos

- Python 3.10 o superior
- Node.js (opcional, para las pruebas del motor en JavaScript)

### Instalación

```bash
pip install -e .
```

Con la interfaz local en Streamlit:

```bash
pip install -e .[gui]
```

### Uso

Línea de comandos:

```bash
pump-system demo
pump-system analyze examples/project.yaml
pump-system gui
```

Python:

```python
from pump_system_analyzer.core.fluid import Water
from pump_system_analyzer.core.curve import Curve, CurveData
from pump_system_analyzer.core.pump import Pump
from pump_system_analyzer.core.system import HydraulicSystem
from pump_system_analyzer.core.solver import Solver

fluid = Water(20.0)
pump = Pump(h_curve=Curve(CurveData(x=[0, 50, 100], y=[50, 40, 20])))
system = HydraulicSystem(static_head=10.0)
system.k_system = 0.012

op = Solver.solve(pump, system, fluid)
print(f"Q = {op.q:.2f} m³/h, H = {op.h:.2f} m")
```

El archivo `index.html` puede abrirse localmente en un navegador sin servidor ni dependencias externas.

### Pruebas

```bash
pytest
node tests/test_engine.js
```

### Licencia

Dominio público bajo [CC0 1.0 Universal](LICENSE). Las dependencias externas declaradas en `pyproject.toml` conservan sus licencias originales.

---

## English

Hydraulic analysis tool for centrifugal pump systems.

Computes the operating point from the intersection of the pump curve and the system curve, together with friction head losses, NPSH verification, affinity laws, series or parallel arrangements, and energy consumption.

### Requirements

- Python 3.10 or higher
- Node.js (optional, for the JavaScript engine tests)

### Installation

```bash
pip install -e .
```

With the local Streamlit interface:

```bash
pip install -e .[gui]
```

### Usage

Command line:

```bash
pump-system demo
pump-system analyze examples/project.yaml
pump-system gui
```

Python:

```python
from pump_system_analyzer.core.fluid import Water
from pump_system_analyzer.core.curve import Curve, CurveData
from pump_system_analyzer.core.pump import Pump
from pump_system_analyzer.core.system import HydraulicSystem
from pump_system_analyzer.core.solver import Solver

fluid = Water(20.0)
pump = Pump(h_curve=Curve(CurveData(x=[0, 50, 100], y=[50, 40, 20])))
system = HydraulicSystem(static_head=10.0)
system.k_system = 0.012

op = Solver.solve(pump, system, fluid)
print(f"Q = {op.q:.2f} m³/h, H = {op.h:.2f} m")
```

The `index.html` file can be opened locally in a browser with no server or external dependencies.

### Tests

```bash
pytest
node tests/test_engine.js
```

### License

Public domain under [CC0 1.0 Universal](LICENSE). External dependencies declared in `pyproject.toml` retain their original licenses.
