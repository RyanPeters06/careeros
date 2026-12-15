# Prompts

One file per prompt (`*.ts`), each exporting a `PROMPT_VERSION` constant that is saved on every run.
All LLM output goes through tool use with a JSON schema generated from Zod, then Zod parsing.
First prompts arrive in M1 (resume import) and M2 (tailoring).
