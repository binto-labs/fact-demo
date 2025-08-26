# FACT Demo - Pseudocode with London School TDD Anchors

## 🎯 Overview
This document provides pseudocode for each component with explicit TDD anchor points following London School methodology.

---

## 1. Cache Manager Component

### TDD Anchor Points
```
TEST_FIRST: Cache hit returns stored value
TEST_FIRST: Cache miss returns null  
TEST_FIRST: Expired entries are treated as misses
TEST_FIRST: Cache stats update correctly
TEST_FIRST: LRU eviction when memory limit reached
```

### Pseudocode Implementation
```pseudocode
CLASS CacheManager:
    PRIVATE storage: IStorage (MOCKED IN TESTS)
    PRIVATE metrics: IMetrics (MOCKED IN TESTS)
    PRIVATE maxMemory: Integer
    PRIVATE currentMemory: Integer
    
    // TDD ANCHOR: Test this with mock storage returning value
    FUNCTION get(key: String) -> CacheEntry | null:
        entry = storage.get(key)
        
        IF entry is null:
            metrics.recordMiss()
            RETURN null
        
        IF entry.expiry < currentTime():
            storage.delete(key)
            metrics.recordMiss()
            RETURN null
        
        metrics.recordHit()
        RETURN entry.value
    
    // TDD ANCHOR: Test storage.set is called with correct params
    FUNCTION set(key: String, value: Any, ttl: Integer = 3600) -> void:
        size = calculateSize(value)
        
        // TDD ANCHOR: Test eviction behavior with mock
        WHILE currentMemory + size > maxMemory:
            evictLRU()
        
        entry = {
            value: value,
            expiry: currentTime() + ttl,
            size: size,
            lastAccessed: currentTime()
        }
        
        storage.set(key, entry)
        currentMemory += size
        metrics.recordSet()
    
    // TDD ANCHOR: Test pattern matching with mocked storage
    FUNCTION invalidate(pattern: String) -> Integer:
        keys = storage.getKeys(pattern)
        count = 0
        
        FOR EACH key IN keys:
            entry = storage.get(key)
            IF entry:
                currentMemory -= entry.size
                storage.delete(key)
                count++
        
        metrics.recordInvalidation(count)
        RETURN count
    
    // TDD ANCHOR: Test correct stats calculation
    FUNCTION getStats() -> CacheStatistics:
        RETURN {
            hitRate: metrics.getHitRate(),
            missRate: metrics.getMissRate(),
            memoryUsage: currentMemory,
            entryCount: storage.count(),
            avgResponseTime: metrics.getAvgResponseTime()
        }
    
    // TDD ANCHOR: Test LRU selection with mocked storage
    PRIVATE FUNCTION evictLRU() -> void:
        oldestKey = storage.getOldestAccessedKey()
        IF oldestKey:
            entry = storage.get(oldestKey)
            currentMemory -= entry.size
            storage.delete(oldestKey)
            metrics.recordEviction()
```

---

## 2. Query Processor Component

### TDD Anchor Points
```
TEST_FIRST: Natural language converts to valid SQL
TEST_FIRST: Cache key generation is deterministic
TEST_FIRST: Invalid queries throw appropriate errors
TEST_FIRST: Query optimization reduces complexity
TEST_FIRST: Parameterized queries prevent injection
```

### Pseudocode Implementation
```pseudocode
CLASS QueryProcessor:
    PRIVATE llm: ILLMService (MOCKED IN TESTS)
    PRIVATE validator: IQueryValidator (MOCKED IN TESTS)
    PRIVATE optimizer: IQueryOptimizer (MOCKED IN TESTS)
    
    // TDD ANCHOR: Test with mocked LLM response
    FUNCTION process(nlQuery: String) -> QueryResult:
        // Validate input
        validation = validator.validate(nlQuery)
        IF NOT validation.isValid:
            THROW InvalidQueryError(validation.errors)
        
        // Generate cache key
        cacheKey = generateCacheKey(nlQuery)
        
        // Convert to SQL (mocked in tests)
        sqlQuery = llm.convertToSQL(nlQuery)
        
        // TDD ANCHOR: Test SQL validation
        IF NOT validator.validateSQL(sqlQuery):
            THROW SQLGenerationError("Invalid SQL generated")
        
        // Optimize query
        optimizedSQL = optimizer.optimize(sqlQuery)
        
        // TDD ANCHOR: Test parameterization
        parameterized = parameterizeQuery(optimizedSQL)
        
        RETURN {
            originalQuery: nlQuery,
            sql: parameterized.sql,
            parameters: parameterized.params,
            cacheKey: cacheKey,
            metadata: {
                complexity: optimizer.getComplexity(),
                estimatedCost: optimizer.getEstimatedCost()
            }
        }
    
    // TDD ANCHOR: Test deterministic key generation
    FUNCTION generateCacheKey(query: String) -> String:
        normalized = normalizeQuery(query)
        hash = sha256(normalized)
        RETURN "query:" + hash
    
    // TDD ANCHOR: Test various normalization cases
    PRIVATE FUNCTION normalizeQuery(query: String) -> String:
        normalized = query.toLowerCase()
        normalized = removeExtraWhitespace(normalized)
        normalized = sortClauses(normalized)
        RETURN normalized
    
    // TDD ANCHOR: Test parameterization prevents injection
    PRIVATE FUNCTION parameterizeQuery(sql: String) -> ParameterizedQuery:
        params = []
        parameterizedSQL = sql
        
        // Find all literal values
        literals = findLiterals(sql)
        
        FOR EACH literal IN literals:
            placeholder = "?"
            params.append(literal.value)
            parameterizedSQL = replace(parameterizedSQL, literal, placeholder)
        
        RETURN {
            sql: parameterizedSQL,
            params: params
        }
```

---

## 3. Data Loader Component

### TDD Anchor Points
```
TEST_FIRST: CSV files parse correctly
TEST_FIRST: Excel files handle multiple sheets
TEST_FIRST: Data validation catches errors
TEST_FIRST: Transformations preserve data integrity
TEST_FIRST: Large files stream efficiently
```

### Pseudocode Implementation
```pseudocode
CLASS DataLoader:
    PRIVATE fileSystem: IFileSystem (MOCKED IN TESTS)
    PRIVATE parser: IDataParser (MOCKED IN TESTS)
    PRIVATE validator: IDataValidator (MOCKED IN TESTS)
    
    // TDD ANCHOR: Test with mocked file system
    FUNCTION load(source: DataSource) -> Dataset:
        // Validate source exists
        IF NOT fileSystem.exists(source.path):
            THROW FileNotFoundError(source.path)
        
        // Determine file type
        fileType = detectFileType(source.path)
        
        // TDD ANCHOR: Test parser selection
        parser = selectParser(fileType)
        
        // Stream large files
        IF fileSystem.getSize(source.path) > LARGE_FILE_THRESHOLD:
            RETURN streamLoad(source, parser)
        
        // Load entire file
        rawData = fileSystem.read(source.path)
        
        // TDD ANCHOR: Test parsing with mock
        parsedData = parser.parse(rawData)
        
        // Validate data
        validation = validator.validate(parsedData)
        IF NOT validation.isValid:
            THROW DataValidationError(validation.errors)
        
        // Transform to normalized format
        normalized = transform(parsedData)
        
        RETURN {
            data: normalized,
            metadata: {
                rowCount: normalized.length,
                columns: extractColumns(normalized),
                source: source,
                loadedAt: currentTime()
            }
        }
    
    // TDD ANCHOR: Test streaming with mock file system
    PRIVATE FUNCTION streamLoad(source: DataSource, parser: IParser) -> Dataset:
        stream = fileSystem.createReadStream(source.path)
        normalized = []
        
        WHILE stream.hasNext():
            chunk = stream.readChunk()
            parsed = parser.parseChunk(chunk)
            validated = validator.validateChunk(parsed)
            
            IF validated.isValid:
                normalized.append(transform(parsed))
            ELSE:
                logError(validated.errors)
        
        RETURN {
            data: normalized,
            metadata: generateMetadata(normalized, source)
        }
    
    // TDD ANCHOR: Test transformation logic
    PRIVATE FUNCTION transform(data: RawData) -> NormalizedData:
        normalized = []
        
        FOR EACH row IN data:
            normalizedRow = {
                id: generateId(row),
                timestamp: parseTimestamp(row),
                values: normalizeValues(row),
                metadata: extractMetadata(row)
            }
            normalized.append(normalizedRow)
        
        RETURN normalized
```

---

## 4. UI Query Component (React)

### TDD Anchor Points
```
TEST_FIRST: Component renders query input
TEST_FIRST: Submit triggers API call
TEST_FIRST: Loading state displays correctly
TEST_FIRST: Results render in table
TEST_FIRST: Error states handle gracefully
```

### Pseudocode Implementation
```pseudocode
COMPONENT QueryInterface:
    STATE query: String = ""
    STATE results: QueryResults | null = null
    STATE loading: Boolean = false
    STATE error: Error | null = null
    
    PROPS api: IQueryAPI (MOCKED IN TESTS)
    PROPS cache: ICacheManager (MOCKED IN TESTS)
    
    // TDD ANCHOR: Test input change updates state
    FUNCTION handleQueryChange(event: ChangeEvent) -> void:
        setState({ query: event.target.value })
    
    // TDD ANCHOR: Test API call with mock
    ASYNC FUNCTION handleSubmit(event: FormEvent) -> void:
        event.preventDefault()
        
        setState({ loading: true, error: null })
        
        TRY:
            // Check cache first (mocked in tests)
            cacheKey = generateCacheKey(state.query)
            cached = await cache.get(cacheKey)
            
            IF cached:
                setState({ results: cached, loading: false })
                RETURN
            
            // Call API (mocked in tests)
            results = await api.executeQuery(state.query)
            
            // Store in cache
            await cache.set(cacheKey, results)
            
            setState({ results: results, loading: false })
        CATCH error:
            setState({ error: error, loading: false })
    
    // TDD ANCHOR: Test render output
    FUNCTION render() -> JSX:
        RETURN (
            <div className="query-interface">
                <form onSubmit={handleSubmit}>
                    <input 
                        value={state.query}
                        onChange={handleQueryChange}
                        placeholder="Ask a question..."
                        disabled={state.loading}
                    />
                    <button type="submit" disabled={state.loading}>
                        {state.loading ? "Processing..." : "Query"}
                    </button>
                </form>
                
                {state.error && <ErrorDisplay error={state.error} />}
                
                {state.results && <ResultsTable results={state.results} />}
                
                <PerformanceMetrics 
                    cacheHit={state.results?.fromCache}
                    responseTime={state.results?.responseTime}
                />
            </div>
        )
```

---

## 5. Performance Monitor Component

### TDD Anchor Points
```
TEST_FIRST: Metrics collection is accurate
TEST_FIRST: Thresholds trigger alerts
TEST_FIRST: Historical data aggregates correctly
TEST_FIRST: Real-time updates work
TEST_FIRST: Export formats are valid
```

### Pseudocode Implementation
```pseudocode
CLASS PerformanceMonitor:
    PRIVATE metricsStore: IMetricsStore (MOCKED IN TESTS)
    PRIVATE alerter: IAlerter (MOCKED IN TESTS)
    PRIVATE aggregator: IAggregator (MOCKED IN TESTS)
    
    // TDD ANCHOR: Test metric recording with mock store
    FUNCTION recordMetric(metric: Metric) -> void:
        metricsStore.store(metric)
        
        // Check thresholds
        IF metric.value > getThreshold(metric.type):
            alerter.trigger({
                type: "threshold_exceeded",
                metric: metric,
                threshold: getThreshold(metric.type)
            })
    
    // TDD ANCHOR: Test aggregation with mock data
    FUNCTION getAggregatedMetrics(period: TimePeriod) -> AggregatedMetrics:
        rawMetrics = metricsStore.getRange(period.start, period.end)
        
        aggregated = {
            avgResponseTime: aggregator.average(rawMetrics, "responseTime"),
            p95ResponseTime: aggregator.percentile(rawMetrics, "responseTime", 95),
            cacheHitRate: aggregator.ratio(rawMetrics, "cacheHits", "totalRequests"),
            errorRate: aggregator.ratio(rawMetrics, "errors", "totalRequests"),
            throughput: aggregator.rate(rawMetrics, "requests", period)
        }
        
        RETURN aggregated
    
    // TDD ANCHOR: Test real-time updates
    FUNCTION subscribeToMetrics(callback: Function) -> Subscription:
        subscription = metricsStore.subscribe((metric) => {
            processed = processMetric(metric)
            callback(processed)
        })
        
        RETURN subscription
    
    // TDD ANCHOR: Test export format generation
    FUNCTION exportMetrics(format: ExportFormat, period: TimePeriod) -> ExportData:
        metrics = getAggregatedMetrics(period)
        
        SWITCH format:
            CASE "csv":
                RETURN exportCSV(metrics)
            CASE "json":
                RETURN exportJSON(metrics)
            CASE "prometheus":
                RETURN exportPrometheus(metrics)
            DEFAULT:
                THROW UnsupportedFormatError(format)
```

---

## 6. Quality Gate Enforcer

### TDD Anchor Points
```
TEST_FIRST: Gate conditions evaluate correctly
TEST_FIRST: Blocking gates prevent progression
TEST_FIRST: Non-blocking gates allow with warnings
TEST_FIRST: Feedback generation is actionable
TEST_FIRST: Override mechanism works with audit
```

### Pseudocode Implementation
```pseudocode
CLASS QualityGateEnforcer:
    PRIVATE gates: Array<QualityGate>
    PRIVATE auditor: IAuditor (MOCKED IN TESTS)
    PRIVATE feedbackGenerator: IFeedbackGenerator (MOCKED IN TESTS)
    
    // TDD ANCHOR: Test gate evaluation logic
    FUNCTION evaluate(submission: CodeSubmission) -> GateResult:
        results = []
        
        FOR EACH gate IN gates:
            result = evaluateGate(gate, submission)
            results.append(result)
            
            // TDD ANCHOR: Test blocking behavior
            IF gate.isBlocking AND NOT result.passed:
                RETURN {
                    status: "blocked",
                    failedGate: gate,
                    results: results,
                    feedback: feedbackGenerator.generate(results)
                }
        
        // All gates passed or non-blocking
        RETURN {
            status: "approved",
            results: results,
            feedback: feedbackGenerator.generate(results)
        }
    
    // TDD ANCHOR: Test individual gate evaluation
    PRIVATE FUNCTION evaluateGate(gate: QualityGate, submission: CodeSubmission) -> GateEvaluation:
        SWITCH gate.type:
            CASE "coverage":
                RETURN evaluateCoverage(gate, submission)
            CASE "complexity":
                RETURN evaluateComplexity(gate, submission)
            CASE "performance":
                RETURN evaluatePerformance(gate, submission)
            CASE "security":
                RETURN evaluateSecurity(gate, submission)
    
    // TDD ANCHOR: Test override with audit
    FUNCTION override(gateResult: GateResult, reason: String, approver: User) -> GateResult:
        IF NOT approver.hasPermission("gate_override"):
            THROW UnauthorizedError("User cannot override gates")
        
        // Record override in audit log
        auditor.recordOverride({
            originalResult: gateResult,
            reason: reason,
            approver: approver,
            timestamp: currentTime()
        })
        
        RETURN {
            ...gateResult,
            status: "approved_with_override",
            overrideReason: reason,
            overrideApprover: approver
        }
```

---

## 🔗 Integration Points

### Agent Coordination Pseudocode
```pseudocode
CLASS SwarmCoordinator:
    PRIVATE agents: Map<String, Agent>
    PRIVATE messageQueue: IMessageQueue (MOCKED IN TESTS)
    
    // TDD ANCHOR: Test task distribution
    FUNCTION distributeTask(task: Task) -> void:
        agent = selectAgent(task.type)
        
        message = {
            taskId: task.id,
            agentId: agent.id,
            specification: task.specification,
            deadline: calculateDeadline(task.priority)
        }
        
        messageQueue.send(agent.queue, message)
        
    // TDD ANCHOR: Test result collection
    FUNCTION collectResults(taskId: String) -> TaskResult:
        results = []
        
        FOR EACH agent IN agents:
            IF agent.hasResult(taskId):
                results.append(agent.getResult(taskId))
        
        RETURN aggregateResults(results)
```

---

## 🎯 Success Validation

Each pseudocode component includes:
1. ✅ Clear TDD anchor points
2. ✅ Mockable dependencies
3. ✅ Single responsibility
4. ✅ Testable behavior
5. ✅ Integration contracts
6. ✅ Error handling paths

This pseudocode serves as the blueprint for all implementation agents, ensuring London School TDD compliance throughout the swarm implementation.