# Primera ejecución de Harvest

El agente consulta una fotografía fija de la finca, pide un informe a un agrónomo y propone un plan de 30 días. El ejercicio termina al imprimir la propuesta. No modifica el mapa ni avanza el reloj.

## Preparación

Desde la raíz del proyecto, con Python 3.13, uv y Codex CLI instalado (probado con 0.164.0):

```sh
uv venv --python 3.13
uv pip install -r requirements.txt
.venv/bin/python -m unittest -v
```

Las pruebas simulan las respuestas del modelo. Para probar Luna, comprobá que Codex indique que usás ChatGPT y que tu plan incluya el modelo. La ejecución consume cuota de Codex. Revisá tu límite y cualquier recarga automática antes de continuar.

```sh
codex login status
.venv/bin/python -m harvest
```

## Desde la finca

Ejecutá `.venv/bin/python -m harvest.web` desde la raíz y abrí [la finca local](http://127.0.0.1:8000). Hacé clic en la casa de Don Winston o en **House**. Si aún no hay una sesión de ChatGPT en Codex CLI, elegí **Sign in with ChatGPT** y completá el inicio de sesión en el navegador que abre Codex. Si ya hay una sesión, Harvest la detecta.

El panel muestra el correo de la cuenta activa de Codex si está disponible. **Cambiar de cuenta** muestra los pasos para conectar otra cuenta. El correo se actualiza al volver a la ventana de Harvest.

`.venv/bin/python -m harvest` usa esa sesión para ejecutar el gestor y el agrónomo con `gpt-6-luna`. Cada ejecución consume cuota de Codex.

## Cierre de una corrida

El simulador registra la entrega, la aceptación y el pago por separado. La aceptación ocurre 7 días después de la entrega y el pago 30 días después de la aceptación. Ambos plazos son parámetros provisionales. La consulta de la corrida conserva los contratos cerrados y el detalle de los pagos.

Cada día se contabilizan los cobros y las multas, y al cierre del mes se descuentan además los salarios y el mantenimiento. Tras esos movimientos, una caja negativa cierra la corrida por insolvencia. Si la caja sigue solvente, la corrida termina por objetivo cumplido o por vencimiento del plazo.

## Qué observar

1. En [__main__.py](__main__.py), `get_farm_status` devuelve los datos iniciales. Identificá qué precios y fechas de cosecha faltan antes de leer la recomendación.
2. El gestor elige una herramienta por turno. Deep Agents ejecuta la consulta y delega mediante `task`. Personalizamos `general-purpose` para tener un único especialista. El agrónomo solo ve el encargo del gestor y no puede llamar herramientas de la finca.
3. El gestor recibe el informe y propone el plan. Una ejecución válida requiere una consulta y una delegación en ese orden. Si falta alguna, el programa falla en vez de presentar un plan sin verificar.
4. Compará el informe con el plan. ¿Qué recomendación conservó el gestor? ¿Inventó alguna cifra? Cambiá la capacidad del camión en la función y observá si cambia la propuesta.

[El adaptador](luna.py) traduce las decisiones de Luna a llamadas de herramientas de LangChain mediante la [salida estructurada de Codex](https://developers.openai.com/codex/noninteractive/). Es específico para este ejercicio. Envía la conversación relevante y las acciones permitidas en lugar de las instrucciones generales del SDK. Cada turno abre una sesión efímera en un directorio temporal. Una ejecución correcta usa cuatro turnos de Codex. No hay alternativa automática de pago.

## LangSmith aplazado

El flujo normal mantiene LangSmith desactivado. Para esta etapa está previsto registrar las acciones y sus resultados localmente.
