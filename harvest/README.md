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

## Qué observar

1. En [__main__.py](__main__.py), `get_farm_status` devuelve los datos iniciales. Identificá qué precios y fechas de cosecha faltan antes de leer la recomendación.
2. El gestor elige una herramienta por turno. Deep Agents ejecuta la consulta y delega mediante `task`. Personalizamos `general-purpose` para tener un único especialista. El agrónomo solo ve el encargo del gestor y no puede llamar herramientas de la finca.
3. El gestor recibe el informe y propone el plan. Una ejecución válida requiere una consulta y una delegación en ese orden. Si falta alguna, el programa falla en vez de presentar un plan sin verificar.
4. Compará el informe con el plan. ¿Qué recomendación conservó el gestor? ¿Inventó alguna cifra? Cambiá la capacidad del camión en la función y observá si cambia la propuesta.

[El adaptador](luna.py) traduce las decisiones de Luna a llamadas de herramientas de LangChain mediante la [salida estructurada de Codex](https://developers.openai.com/codex/noninteractive/). Es específico para este ejercicio. Envía la conversación relevante y las acciones permitidas en lugar de las instrucciones generales del SDK. Cada turno abre una sesión efímera en un directorio temporal. Una ejecución correcta usa cuatro turnos de Codex. No hay alternativa automática de pago.

## Trazas opcionales

El comando normal desactiva el envío a LangSmith. Para observar el flujo en una organización personal gratuita sin tarjeta, verificá primero los [límites](https://docs.langchain.com/langsmith/billing). El envío comparte los mensajes, datos de prueba y resultados con LangSmith. No incluyas datos privados. En zsh:

```zsh
read -rs 'LANGSMITH_API_KEY?Clave de LangSmith: '
LANGSMITH_API_KEY="$LANGSMITH_API_KEY" .venv/bin/python -m harvest --trace
unset LANGSMITH_API_KEY
```

En el proyecto `harvest`, buscá `Harvest · 30 días`. Revisá la entrada y la salida de `get_farm_status` y `task`. Las trazas cubren el flujo de LangChain. El adaptador no reporta los tokens internos ni el costo de Codex.
