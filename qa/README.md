# FACT Demo Quality Assurance System

A comprehensive quality assurance system implementing London School TDD principles with automated quality gates and continuous monitoring.

## 🏗️ Architecture Overview

The QA system consists of four specialized agents that work together to enforce quality standards:

### 🛡️ Quality Gatekeeper Agent
- **Purpose**: Enforces all quality standards with blocking decisions
- **Location**: `/workspaces/FACT/qa/agents/quality-gatekeeper.js`
- **Responsibilities**:
  - TDD compliance validation (London School patterns)
  - Test coverage enforcement (≥95%)
  - Code quality assessment
  - Security compliance checking
  - Performance threshold validation
- **Decision Type**: Blocking for critical issues

### 🧪 Test Runner Agent
- **Purpose**: Continuous test execution with London School TDD validation
- **Location**: `/workspaces/FACT/qa/agents/test-runner.js`
- **Responsibilities**:
  - Execute all test suites (unit, integration)
  - Coverage analysis and reporting
  - London School TDD pattern validation
  - Mutation testing (optional)
  - Continuous file watching
- **Decision Type**: Blocking for test failures

### ⚡ Performance Monitor Agent
- **Purpose**: Performance metrics validation and bottleneck detection
- **Location**: `/workspaces/FACT/qa/agents/performance-monitor.js`
- **Responsibilities**:
  - Monitor response times and throughput
  - Cache hit rate validation (≥85%)
  - Memory usage tracking
  - Performance benchmarking
  - Bottleneck identification
- **Decision Type**: Non-blocking warnings (configurable)

### 🔐 Security Auditor Agent
- **Purpose**: Comprehensive security vulnerability scanning
- **Location**: `/workspaces/FACT/qa/agents/security-auditor.js`
- **Responsibilities**:
  - Static code security analysis
  - Dependency vulnerability scanning
  - Authentication/authorization checks
  - Input validation analysis
  - Compliance validation
- **Decision Type**: Blocking for critical vulnerabilities

## 🚦 Quality Gates Configuration

Quality gates are defined in `/workspaces/FACT/qa/config/quality-gates.yaml`:

### Gate 1: TDD Compliance (Blocking)
- Tests written before implementation
- London School patterns (mocks, behavior testing)
- Compliance score ≥80%

### Gate 2: Test Coverage (Blocking)
- Statement coverage ≥95%
- Branch coverage ≥95%
- Function coverage ≥95%
- Line coverage ≥95%

### Gate 3: Code Quality (Blocking)
- Cyclomatic complexity <10
- Code duplication <3%
- Style compliance ≥95%

### Gate 4: Performance (Non-blocking)
- Cache hit rate ≥85%
- Response time <100ms
- Memory usage <500MB

### Gate 5: Security (Blocking)
- Zero critical vulnerabilities
- Zero high vulnerabilities
- Input validation coverage 100%

## 🔄 Integration Hooks

### Pre-Task Hook
- **Location**: `/workspaces/FACT/qa/scripts/hooks/pre-task.js`
- **Triggers**: Before any agent starts working
- **Actions**:
  - Validate agent boundaries
  - Check TDD requirements
  - Initialize quality tracking
  - Setup mock frameworks

### Post-Edit Hook
- **Location**: `/workspaces/FACT/qa/scripts/hooks/post-edit.js`
- **Triggers**: After any file edit operation
- **Actions**:
  - Run affected tests
  - Update coverage metrics
  - Validate London School patterns
  - Check security patterns
  - Update performance baselines

### Post-Task Hook
- **Location**: `/workspaces/FACT/qa/scripts/hooks/post-task.js`
- **Triggers**: After agent completes a task
- **Actions**:
  - Run full test suite
  - Generate quality report
  - Update quality metrics
  - Validate all gates
  - Send quality notifications

## 🚀 Quick Start

### Initialize QA System
```bash
npm run qa:init
```

### Run Quality Assessment
```bash
# Full assessment
npm run qa:assess

# Specific files
npm run qa:assess src/cache.js src/query.js
```

### Start Continuous Monitoring
```bash
npm run qa:monitor
```

### Generate Compliance Report
```bash
npm run qa:compliance
```

### Individual Agent Commands
```bash
# Test Runner
npm run test:tdd

# Security Scan
npm run security:scan

# Performance Analysis
npm run performance:analyze

# Quality Check
npm run quality:check
```

## 📊 Dashboard and Reporting

### Quality Dashboard
- **Location**: `/workspaces/FACT/qa/reports/dashboard.html`
- **Update**: `npm run qa:dashboard`
- **Features**:
  - Real-time quality metrics
  - Pass/fail rates
  - Trend analysis
  - Performance indicators

### Report Locations
- **Test Reports**: `/workspaces/FACT/qa/reports/tests/`
- **Coverage Reports**: `/workspaces/FACT/qa/reports/coverage/`
- **Security Reports**: `/workspaces/FACT/qa/reports/security/`
- **Performance Reports**: `/workspaces/FACT/qa/reports/performance/`
- **Quality Reports**: `/workspaces/FACT/qa/reports/quality/`
- **Compliance Reports**: `/workspaces/FACT/qa/reports/compliance/`

## 🎭 London School TDD Implementation

### Core Principles
1. **Test Behavior, Not Implementation**
2. **Use Mocks for All Collaborators**
3. **One Assertion Per Test**
4. **Descriptive Test Names**
5. **Arrange-Act-Assert Structure**

### Mock Framework Setup
- **Framework**: Jest with custom London School extensions
- **Configuration**: `/workspaces/FACT/qa/config/jest.setup.js`
- **Pattern Validation**: Automated in post-edit hooks

### Test Structure Template
```javascript
describe('ComponentName', () => {
  let component;
  let mockCollaborator;

  beforeEach(() => {
    mockCollaborator = jest.fn();
    component = new Component(mockCollaborator);
  });

  describe('when performing action', () => {
    it('should exhibit expected behavior', async () => {
      // Arrange
      const input = 'test-input';
      mockCollaborator.mockResolvedValue('expected-response');

      // Act
      const result = await component.performAction(input);

      // Assert
      expect(result).toEqual('expected-outcome');
      expect(mockCollaborator).toHaveBeenCalledWith(input);
    });
  });
});
```

## 🔧 Agent Coordination Protocol

### Message Contracts
All agents communicate through standardized message formats:

#### Task Assignment Message
```json
{
  "taskId": "uuid",
  "agentId": "agent-identifier",
  "type": "implementation|test|review",
  "specification": {},
  "dependencies": [],
  "deadline": "ISO8601"
}
```

#### Quality Gate Response
```json
{
  "taskId": "uuid",
  "status": "approved|rejected|needs-revision",
  "metrics": {
    "coverage": 95.5,
    "complexity": 7,
    "performance": "pass"
  },
  "feedback": []
}
```

### Agent Boundaries
- **Quality Gatekeeper**: Read-only access, cannot modify code
- **Test Runner**: Read-only access, cannot modify production code
- **Performance Monitor**: Monitoring only, no code changes
- **Security Auditor**: Read-only access, generates reports only

## 📈 Quality Metrics

### Development Metrics
- Test coverage percentage
- Test execution time
- Code review turnaround
- Defect escape rate

### Runtime Metrics
- Query response times
- Cache hit/miss rates
- Error rates
- Cost per query

### Quality Metrics
- Test failure rate
- Code complexity trends
- Technical debt accumulation
- Security vulnerability count

## 🚨 Alerting and Notifications

### Critical Alerts
- Security vulnerability detected
- Test coverage drop ≥5%
- Performance degradation ≥20%
- Critical quality gate failures

### Warning Alerts
- Quality gate failure rate increase
- Technical debt accumulation
- Medium severity issues
- Performance threshold warnings

### Notification Channels
- Agent notifications
- Quality dashboard updates
- Development team alerts
- Management reports

## 🔐 Compliance Framework

### Supported Frameworks
- OWASP Top 10
- ISO 27001 (partial)
- Custom security standards
- TDD compliance standards

### Audit Requirements
- Monthly compliance reports
- Automated evidence collection
- Quality gate decision tracking
- Continuous monitoring logs

## 🛠️ Configuration

### Environment Variables
```bash
# Optional: Customize thresholds
export QA_COVERAGE_THRESHOLD=95
export QA_PERFORMANCE_THRESHOLD=100
export QA_COMPLEXITY_THRESHOLD=10
export QA_SECURITY_LEVEL=critical
```

### Custom Configuration
Edit `/workspaces/FACT/qa/config/quality-gates.yaml` to customize:
- Quality thresholds
- Gate blocking behavior
- Hook configurations
- Reporting preferences

## 🤝 Contributing

When contributing to the QA system:

1. **Follow London School TDD** - Write tests first with mocks
2. **Maintain Agent Boundaries** - Respect read-only restrictions
3. **Update Quality Gates** - Modify configuration as needed
4. **Document Changes** - Update this README for significant changes
5. **Test Quality Tools** - Ensure QA agents work correctly

## 🆘 Troubleshooting

### Common Issues

#### "Agent boundaries violation"
- Check that agents only access allowed directories
- Review agent boundary configuration

#### "TDD compliance failure"
- Ensure tests are written before implementation
- Use mocks for all external dependencies
- Follow London School patterns

#### "Quality gate timeout"
- Increase timeout in agent configuration
- Check for infinite loops in quality checks
- Review system resource usage

#### "Coverage calculation errors"
- Verify Jest configuration
- Check test file naming conventions
- Ensure coverage tools are installed

### Debug Mode
```bash
# Enable verbose logging
DEBUG=qa:* npm run qa:assess

# Run specific agent in debug mode
DEBUG=qa:gatekeeper node qa/agents/quality-gatekeeper.js evaluate
```

## 📞 Support

For issues with the QA system:
1. Check the troubleshooting section above
2. Review agent logs in `/workspaces/FACT/qa/reports/`
3. Validate configuration in `/workspaces/FACT/qa/config/`
4. Create an issue with detailed error information

---

**Quality is not an accident; it is the result of intelligent effort.** - John Ruskin