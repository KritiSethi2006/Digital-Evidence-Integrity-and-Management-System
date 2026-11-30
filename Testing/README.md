# ForensiChain isolated browser tests

This folder contains the Playwright test harness and a disposable copy of the app under `app-copy`. The original project files and its `.data` database are not used by the test server.

## Run the tests

Open a terminal in this `Testing` folder, then run:

```bash
npm install
npx playwright install chromium
npm run test:e2e
```

Open the generated HTML report with:

```bash
npm run test:report
```

The temporary app runs at `http://127.0.0.1:3174`. Its SQLite records and uploaded test files are stored only in `app-copy/.data`.

## Coverage

- Invalid login is rejected.
- Police, FSL, Court, and Admin demo accounts open their own dashboards.
- Police can create a case and register evidence; the same file is accepted into FSL examination, examined, hash-verified, marked FSL approved, and shown in the Court custody log.
- An altered file at FSL intake is flagged as an integrity alert.

Test uploads are generated in memory and are not real evidence files.
