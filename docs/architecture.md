# System Architecture

```mermaid
flowchart TB
    subgraph Client["Frontend (React 18 + Vite + Tailwind)"]
        UI["Pages & Components"]
        HookForm["React Hook Form + Zod"]
        Monaco["Monaco Code Editor"]
        SimplePeer["WebRTC (simple-peer)"]
        SocketClient["Socket.io Client"]
        AxiosClient["Axios (JWT + Auto-Refresh)"]
    end

    subgraph Backend["Backend (Node.js + Express + Socket.io)"]
        APIRoutes["REST API /api/v1"]
        AuthMW["JWT & RBAC Middleware"]
        Validation["Zod Schemas & Sanitizer"]
        Controllers["Controllers"]
        Services["Domain Services\n(Scoring, Scheduling, PDF, Email, Code Exec)"]
        Cron["node-cron\n(24h & 1h Reminders)"]
        SocketNS["Socket.io Namespaces\n(/notifications, /interview)"]
    end

    subgraph Storage["Data & External Services"]
        MySQL[("MySQL 8\n(Sequelize ORM)")]
        Uploads[("Local /uploads\nResumes, Logos, Offers")]
        SMTP["SMTP Server\n(Nodemailer)"]
        Judge0["Judge0 CE API\n(or Local Sandbox)"]
        STUN["STUN/TURN Servers"]
    end

    UI --> AxiosClient --> APIRoutes
    UI --> HookForm
    UI --> Monaco
    UI --> SimplePeer
    SimplePeer <-->|P2P Media| STUN
    SocketClient <-->|WS| SocketNS

    APIRoutes --> AuthMW --> Validation --> Controllers --> Services
    Services --> MySQL
    Services --> Uploads
    Services --> SMTP
    Services --> Judge0
    Services --> SocketNS
    Cron --> Services
```
