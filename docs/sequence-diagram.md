# Sequence Diagram: Apply -> Schedule -> Interview -> Offer

```mermaid
sequenceDiagram
    actor Candidate
    actor Recruiter
    actor Interviewer
    participant Client as React Frontend
    participant API as Express REST API
    participant Socket as Socket.io (/notifications & /interview)
    participant DB as MySQL 8
    participant Mail as Nodemailer + PDFKit

    Candidate->>Client: Upload Resume & Click Apply
    Client->>API: POST /api/v1/applications
    API->>DB: Compute Match Score & Save Application (Stage: Applied)
    API->>Mail: Send Application Confirmation Email
    API->>Socket: Emit new_notification to Recruiter
    API-->>Client: 201 Created

    Recruiter->>Client: Move Candidate to Technical & Schedule Interview
    Client->>API: POST /api/v1/interviews
    API->>DB: Check Slot Conflicts & Save Interview + Room Token
    API->>Mail: Send Invite Email with .ics Attachment
    API->>Socket: Emit interview_scheduled to Candidate & Interviewer
    API-->>Client: 201 Created

    Candidate->>Client: Join Live Interview Room
    Interviewer->>Client: Join Live Interview Room
    Client->>API: GET /api/v1/interviews/room/:token (Verify Auth & Window)
    Client->>Socket: Connect /interview (WebRTC Signaling, Chat, Monaco Code Sync)
    Interviewer->>Client: Run Code & Submit Structured Feedback
    Client->>API: POST /api/v1/feedback
    API->>DB: Save Ratings & Recommendation

    Recruiter->>Client: Generate & Send Offer Letter
    Client->>API: POST /api/v1/offers
    API->>Mail: Generate PDF Offer (PDFKit) & Email Candidate
    API->>Socket: Emit offer_received to Candidate
    Candidate->>Client: Accept Offer Online
    Client->>API: PATCH /api/v1/offers/:id/respond (accepted)
    API->>DB: Update Offer & Move Application Stage to Hired
    API->>Socket: Emit offer_accepted to Recruiter
```
