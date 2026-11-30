**ForensiChain Digital Evidence Integrity Management System**



ForensiChain is a training prototype for managing digital evidence and tracking its chain of custody. It provides separate workspaces for Police, Forensic Science Laboratory (FSL), Court, and Admin users.



**What the system does: -**



\- **Police:** Register evidence against a case, upload the original file, and submit evidence to FSL.

\- **FSL:** Receive evidence and compare its SHA-256 hash with the Police registration. Matching evidence can proceed to examination, where examiners record findings and verify the evidence hash again before approval. A mismatch raises an integrity alert.

\- **Court:** View case, evidence, and custody records.

\- **Admin:** Manage users and departments, and check the audit hash chain.

\- **Chain of Custody:** Record evidence actions and custody events in a shared audit history.



**Technology**



The project uses a vanilla HTML, CSS, and JavaScript frontend with a local Node.js backend and SQLite database. The server uses Node.js built-in modules, so installing npm packages is not required to run the application.



**Run Locally**



1\. Install Node.js 22.13 or later.

2\. Open a terminal in the project folder.

3\. Run `npm start`.

4\. Open \[http://127.0.0.1:3000](http://127.0.0.1:3000).



The first run creates a local SQLite database and a private folder for uploaded evidence under `.data/`.



**Demo Accounts**



The sign-in page provides four demo accounts. Their initial password is `HELLO WORLD`. Use the application with sample data only.



**Prototype Limitations**



ForensiChain is a training prototype, not a certified forensic or evidence-management platform. Its audit hash chain can help detect edits, but it does not provide digital signatures, trusted timestamps, write-once storage, or legal certification. Do not use it to manage real evidence or real user credentials.

