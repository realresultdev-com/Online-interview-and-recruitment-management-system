# Use-Case Diagram

```mermaid
flowchart LR
    Admin(["Admin"])
    Recruiter(["Recruiter / HR"])
    Interviewer(["Interviewer"])
    Candidate(["Candidate"])

    subgraph Platform["Online Interview & Recruitment Management System"]
        UC1["Manage Users & Companies"]
        UC2["View Platform Analytics & Audit Logs"]
        UC3["Manage Company Profile & Post Jobs"]
        UC4["Configure Hiring Pipeline & Pre-Screen Tests"]
        UC5["Screen Applicants, Kanban & Export CSV"]
        UC6["Schedule Interviews & Detect Conflicts"]
        UC7["Generate & Send PDF Offer Letters"]
        UC8["Manage Availability Slots"]
        UC9["Conduct Live Video & Coding Interviews"]
        UC10["Submit Structured Feedback & Ratings"]
        UC11["Build Profile & Upload/Parse Resume"]
        UC12["Search Jobs, Apply & Take MCQ Quiz"]
        UC13["Confirm/Reschedule Interviews & Accept Offer"]
    end

    Admin --> UC1
    Admin --> UC2
    Recruiter --> UC3
    Recruiter --> UC4
    Recruiter --> UC5
    Recruiter --> UC6
    Recruiter --> UC7
    Interviewer --> UC8
    Interviewer --> UC9
    Interviewer --> UC10
    Candidate --> UC11
    Candidate --> UC12
    Candidate --> UC13
    Candidate --> UC9
```
