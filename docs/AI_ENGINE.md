# Language and computation
app/providers.py recognizes Indian salary units, selected cities, simple rent phrases and years. City and salary mentions are paired by order. Confirm each match. Missing values start at zero in manual forms. Clarification prompts request actual net pay, costs and priorities. The assistant accepts selected saved context and uses computed summaries for risk, scores, salary equivalence and checklists. It does not interpret every follow-up.

Optional local classification uses OLLAMA_MODEL and http://127.0.0.1:11434/api/generate. Configure only an already installed, appropriately licensed model. No automatic installation. Enable consent in settings to send the description locally. Pydantic validates the category against six enum values. Requests time out after four seconds with one retry and deterministic fallback. No LLM is used for numerical computation. External AI, real-time research and model training are disabled.

app/model.py validates the decision, app/simulation.py computes cash flow and ranks eligible alternatives and app/report.py renders a separate page per option. The last 16 validated scenarios are cached in process memory.
