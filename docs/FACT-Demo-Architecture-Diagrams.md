# FACT Demo - System Architecture Diagrams

## 🏗️ High-Level System Architecture

```mermaid
graph TB
    subgraph "User Interface Layer"
        UI[Natural Language Interface]
        DEMO[Demo Dashboard]
        PERF[Performance Monitor UI]
    end
    
    subgraph "FACT Core Layer"
        QP[Query Processor]
        CM[Cache Manager]
        TE[Tool Executor]
        VAL[Validator]
    end
    
    subgraph "Data Layer"
        DL[Data Loader]
        SA[Storage Adapter]
        MC[Metrics Collector]
    end
    
    subgraph "Quality Assurance Layer"
        QG[Quality Gatekeeper]
        TR[Test Runner]
        PM[Performance Monitor]
        SEC[Security Auditor]
    end
    
    UI --> QP
    DEMO --> CM
    PERF --> MC
    
    QP --> CM
    QP --> TE
    QP --> VAL
    
    CM --> SA
    TE --> DL
    
    QG --> TR
    QG --> PM
    QG --> SEC
```

## 🤖 Swarm Agent Topology

```mermaid
graph TD
    MO[Master Orchestrator]
    
    subgraph "Specification Agents"
        RA[Requirements Analyst]
        TSA[Test Specification Agent]
    end
    
    subgraph "Implementation Agents"
        CIA[Cache Implementation Agent]
        QPA[Query Processor Agent]
        UIA[UI Component Agent]
        DLA[Data Loader Agent]
    end
    
    subgraph "Quality Agents"
        QGA[Quality Gatekeeper Agent]
        TRA[Test Runner Agent]
        PMA[Performance Monitor Agent]
        SAA[Security Auditor Agent]
    end
    
    subgraph "Integration Agents"
        AIA[API Integration Agent]
        DBA[Database Adapter Agent]
    end
    
    MO --> RA
    MO --> TSA
    
    RA --> CIA
    RA --> QPA
    RA --> UIA
    RA --> DLA
    
    TSA --> TRA
    
    CIA --> QGA
    QPA --> QGA
    UIA --> QGA
    DLA --> QGA
    
    QGA --> TRA
    QGA --> PMA
    QGA --> SAA
    
    AIA --> QGA
    DBA --> QGA
```

## 📊 Data Flow Architecture

```mermaid
sequenceDiagram
    participant User
    participant UI as UI Layer
    participant QP as Query Processor
    participant CM as Cache Manager
    participant TE as Tool Executor
    participant DB as Database
    participant QG as Quality Gate
    
    User->>UI: Natural Language Query
    UI->>QP: Process Query
    QP->>CM: Check Cache
    
    alt Cache Hit
        CM-->>QP: Return Cached Result
        QP-->>UI: Return Result
        UI-->>User: Display Result
    else Cache Miss
        QP->>TE: Execute Query
        TE->>DB: Run SQL
        DB-->>TE: Return Data
        TE-->>QP: Process Result
        QP->>CM: Store in Cache
        QP->>QG: Quality Check
        QG-->>QP: Approved
        QP-->>UI: Return Result
        UI-->>User: Display Result
    end
```

## 🧪 London School TDD Flow

```mermaid
graph LR
    subgraph "Test First"
        WT[Write Test]
        MT[Mock Dependencies]
        VF[Verify Failure]
    end
    
    subgraph "Implementation"
        MI[Minimal Implementation]
        PT[Pass Test]
    end
    
    subgraph "Refactor"
        RF[Refactor Code]
        GT[Green Tests]
        QC[Quality Check]
    end
    
    WT --> MT
    MT --> VF
    VF --> MI
    MI --> PT
    PT --> RF
    RF --> GT
    GT --> QC
    QC --> WT
```

## 🔒 Security Architecture

```mermaid
graph TB
    subgraph "Input Layer"
        IN[User Input]
        VS[Input Validator]
        SAN[Sanitizer]
    end
    
    subgraph "Processing Layer"
        AUTH[Authentication]
        AUTHZ[Authorization]
        PARAM[Query Parameterization]
    end
    
    subgraph "Data Layer"
        RO[Read-Only Access]
        ENC[Encryption at Rest]
        AUDIT[Audit Logger]
    end
    
    subgraph "Security Monitoring"
        SCAN[Vulnerability Scanner]
        MON[Security Monitor]
        ALERT[Alert System]
    end
    
    IN --> VS
    VS --> SAN
    SAN --> AUTH
    AUTH --> AUTHZ
    AUTHZ --> PARAM
    PARAM --> RO
    RO --> ENC
    ENC --> AUDIT
    
    SCAN --> MON
    MON --> ALERT
```

## 💾 Cache Strategy Architecture

```mermaid
graph TD
    subgraph "Cache Layers"
        L1[L1: Memory Cache<br/>TTL: 5 min]
        L2[L2: Persistent Cache<br/>TTL: 1 hour]
        L3[L3: Distributed Cache<br/>TTL: 24 hours]
    end
    
    subgraph "Cache Policies"
        LRU[LRU Eviction]
        TTL[TTL Management]
        INV[Invalidation Rules]
    end
    
    subgraph "Cache Keys"
        NORM[Query Normalization]
        HASH[SHA-256 Hashing]
        VER[Version Prefix]
    end
    
    L1 --> L2
    L2 --> L3
    
    LRU --> L1
    TTL --> L2
    INV --> L3
    
    NORM --> HASH
    HASH --> VER
```

## 🚦 Quality Gate Pipeline

```mermaid
graph LR
    subgraph "Code Submission"
        CS[Code Submitted]
        PC[Pre-commit Hooks]
    end
    
    subgraph "Gate 1: TDD"
        TDD[TDD Compliance]
        COV[Coverage Check]
    end
    
    subgraph "Gate 2: Quality"
        COMP[Complexity Analysis]
        LINT[Linting]
        DUP[Duplication Check]
    end
    
    subgraph "Gate 3: Security"
        VULN[Vulnerability Scan]
        DEP[Dependency Check]
    end
    
    subgraph "Gate 4: Performance"
        BENCH[Benchmarks]
        MEM[Memory Profile]
    end
    
    subgraph "Deployment"
        APPR[Approved]
        DEPLOY[Deploy]
    end
    
    CS --> PC
    PC --> TDD
    TDD --> COV
    COV --> COMP
    COMP --> LINT
    LINT --> DUP
    DUP --> VULN
    VULN --> DEP
    DEP --> BENCH
    BENCH --> MEM
    MEM --> APPR
    APPR --> DEPLOY
```

## 📈 Performance Monitoring Architecture

```mermaid
graph TB
    subgraph "Metrics Collection"
        RT[Response Time]
        CHR[Cache Hit Rate]
        QPS[Queries Per Second]
        ERR[Error Rate]
    end
    
    subgraph "Aggregation"
        AVG[Averages]
        P95[95th Percentile]
        P99[99th Percentile]
    end
    
    subgraph "Visualization"
        DASH[Dashboard]
        GRAF[Grafana]
        ALERT[Alerts]
    end
    
    subgraph "Storage"
        TS[Time Series DB]
        LOG[Log Storage]
    end
    
    RT --> AVG
    CHR --> AVG
    QPS --> P95
    ERR --> P99
    
    AVG --> DASH
    P95 --> GRAF
    P99 --> ALERT
    
    DASH --> TS
    GRAF --> TS
    ALERT --> LOG
```

## 🔄 Agent Communication Flow

```mermaid
sequenceDiagram
    participant MO as Master Orchestrator
    participant RA as Requirements Agent
    participant IA as Implementation Agent
    participant QG as Quality Gatekeeper
    participant TR as Test Runner
    
    MO->>RA: Assign Specification Task
    RA->>RA: Create Specification
    RA-->>MO: Specification Complete
    
    MO->>IA: Assign Implementation Task
    IA->>IA: Write Tests First
    IA->>IA: Implement Code
    IA-->>QG: Submit for Review
    
    QG->>TR: Run Tests
    TR-->>QG: Test Results
    
    alt Tests Pass
        QG-->>IA: Approved
        IA-->>MO: Task Complete
    else Tests Fail
        QG-->>IA: Feedback
        IA->>IA: Fix Issues
        IA-->>QG: Resubmit
    end
```

## 🎯 Integration Points

```mermaid
graph TD
    subgraph "External Integrations"
        API[REST API]
        WS[WebSocket]
        MCP[MCP Protocol]
    end
    
    subgraph "Internal Components"
        CORE[FACT Core]
        CACHE[Cache Layer]
        DATA[Data Layer]
    end
    
    subgraph "Adapters"
        HTTP[HTTP Adapter]
        SQL[SQL Adapter]
        FS[File System Adapter]
    end
    
    API --> HTTP
    WS --> HTTP
    MCP --> CORE
    
    HTTP --> CORE
    CORE --> CACHE
    CACHE --> DATA
    
    DATA --> SQL
    DATA --> FS
```

## 📦 Deployment Architecture

```mermaid
graph TB
    subgraph "Development"
        DEV[Local Development]
        TEST[Test Environment]
    end
    
    subgraph "CI/CD Pipeline"
        CI[GitHub Actions]
        BUILD[Build & Test]
        QA[Quality Gates]
    end
    
    subgraph "Production"
        PROD[Production Server]
        MON[Monitoring]
        BAK[Backup]
    end
    
    DEV --> CI
    CI --> BUILD
    BUILD --> QA
    QA --> TEST
    TEST --> PROD
    PROD --> MON
    PROD --> BAK
```

---

## 📋 Architecture Principles

1. **Separation of Concerns**: Each layer has distinct responsibilities
2. **Loose Coupling**: Components communicate through interfaces
3. **High Cohesion**: Related functionality grouped together
4. **Scalability**: Horizontal scaling through distributed caching
5. **Resilience**: Circuit breakers and fallback mechanisms
6. **Security First**: Defense in depth approach
7. **Testability**: All components designed for testing
8. **Observability**: Comprehensive monitoring and logging

---

*These diagrams provide the visual blueprint for the FACT demo implementation, ensuring all agents understand the system architecture and their place within it.*