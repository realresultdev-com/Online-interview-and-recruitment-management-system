# Entity-Relationship Diagram

```mermaid
erDiagram
    ROLES ||--o{ USERS : assigns
    USERS ||--o{ REFRESH_TOKENS : owns
    USERS ||--o| CANDIDATE_PROFILES : has
    USERS ||--o{ COMPANIES : manages
    USERS ||--o{ NOTIFICATIONS : receives
    USERS ||--o{ AUDIT_LOGS : triggers
    USERS ||--o{ INTERVIEWER_AVAILABILITIES : sets

    CANDIDATE_PROFILES ||--o{ EDUCATION : contains
    CANDIDATE_PROFILES ||--o{ EXPERIENCE : contains
    CANDIDATE_PROFILES ||--o{ CANDIDATE_SKILLS : lists
    SKILLS ||--o{ CANDIDATE_SKILLS : referenced_in

    USERS ||--o{ RESUMES : uploads
    COMPANIES ||--o{ JOBS : posts
    JOBS ||--o{ JOB_SKILLS : requires
    SKILLS ||--o{ JOB_SKILLS : referenced_in
    JOBS ||--o{ PIPELINE_STAGES : defines
    JOBS ||--o{ APPLICATIONS : receives
    JOBS ||--o{ TESTS : attaches

    USERS ||--o{ APPLICATIONS : submits
    RESUMES ||--o{ APPLICATIONS : attached_to
    PIPELINE_STAGES ||--o{ APPLICATIONS : current_stage
    APPLICATIONS ||--o{ APPLICATION_STAGE_HISTORY : tracks
    APPLICATIONS ||--o{ INTERVIEWS : schedules
    APPLICATIONS ||--o| OFFERS : results_in
    APPLICATIONS ||--o{ TEST_ATTEMPTS : includes

    INTERVIEWS ||--o{ INTERVIEW_PARTICIPANTS : includes
    USERS ||--o{ INTERVIEW_PARTICIPANTS : participates
    INTERVIEWS ||--o{ INTERVIEW_FEEDBACK : receives
    USERS ||--o{ INTERVIEW_FEEDBACK : authors

    TESTS ||--o{ TEST_QUESTIONS : contains
    QUESTIONS ||--o{ TEST_QUESTIONS : included_in
    TESTS ||--o{ TEST_ATTEMPTS : attempted_in
```
