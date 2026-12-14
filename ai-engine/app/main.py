import os, secrets
from fastapi import FastAPI, Header, HTTPException, Depends, Response
from .model import Decision, Finance, finance
from .providers import Query, parse, explain
from .simulation import simulate
from .report import pdf


def protect(x_engine_key: str = Header(default="")):
    key = os.getenv("ENGINE_KEY", "")
    if len(key) < 32 or not secrets.compare_digest(key.encode(), x_engine_key.encode()):
        raise HTTPException(403)


app = FastAPI(
    dependencies=[Depends(protect)], docs_url=None, redoc_url=None, openapi_url=None
)


@app.post("/simulate")
def run(d: Decision):
    return simulate(d)


@app.post("/demo")
def demo(d: Decision):
    if d.iterations != 1000 or len(d.options) != 2 or d.months > 60:
        raise HTTPException(422)
    return simulate(d)


@app.post("/pdf")
def export(d: Decision):
    return Response(pdf(d), media_type="application/pdf")


@app.post("/finance")
def calculator(f: Finance):
    return finance(f)


@app.post("/parse-decision")
@app.post("/clarifications")
def extract(q: Query):
    return parse(q)


@app.post("/chat")
@app.post("/explain")
def chat(q: Query):
    return explain(q)
