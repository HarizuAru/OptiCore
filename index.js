// ==========================================================================
// Tactical Arknights UI - JS Controller & Simulation Engine
// ==========================================================================

// Pre-calculated Full Factorial Experiment Data (Generated from Python Sim)
const FACTORIAL_DATA = [
    { run: 1, protocol: 'OSPF', acl: 10, pps: 10000, cpu: 5.32, mem: 80.01, delay: 5.34, loss: 0.0000 },
    { run: 2, protocol: 'OSPF', acl: 10, pps: 50000, cpu: 26.10, mem: 80.03, delay: 6.13, loss: 0.0000 },
    { run: 3, protocol: 'OSPF', acl: 10, pps: 100000, cpu: 52.21, mem: 80.08, delay: 8.03, loss: 0.0000 },
    { run: 4, protocol: 'OSPF', acl: 100, pps: 10000, cpu: 7.17, mem: 80.01, delay: 7.26, loss: 0.0000 },
    { run: 5, protocol: 'OSPF', acl: 100, pps: 50000, cpu: 35.13, mem: 80.06, delay: 8.91, loss: 0.0000 },
    { run: 6, protocol: 'OSPF', acl: 100, pps: 100000, cpu: 70.28, mem: 80.17, delay: 15.19, loss: 0.0000 },
    { run: 7, protocol: 'OSPF', acl: 1000, pps: 10000, cpu: 25.59, mem: 80.05, delay: 29.20, loss: 0.0000 },
    { run: 8, protocol: 'OSPF', acl: 1000, pps: 50000, cpu: 100.00, mem: 82.93, delay: 43988.38, loss: 16.3276 },
    { run: 9, protocol: 'OSPF', acl: 1000, pps: 100000, cpu: 100.00, mem: 82.93, delay: 47907.77, loss: 58.1675 },
    { run: 10, protocol: 'EIGRP', acl: 10, pps: 10000, cpu: 8.39, mem: 40.01, delay: 8.56, loss: 0.0000 },
    { run: 11, protocol: 'EIGRP', acl: 10, pps: 50000, cpu: 41.16, mem: 40.05, delay: 11.08, loss: 0.0000 },
    { run: 12, protocol: 'EIGRP', acl: 10, pps: 100000, cpu: 82.32, mem: 40.16, delay: 26.94, loss: 0.0000 },
    { run: 13, protocol: 'EIGRP', acl: 100, pps: 10000, cpu: 10.24, mem: 40.01, delay: 10.56, loss: 0.0000 },
    { run: 14, protocol: 'EIGRP', acl: 100, pps: 50000, cpu: 50.19, mem: 40.08, delay: 15.03, loss: 0.0000 },
    { run: 15, protocol: 'EIGRP', acl: 100, pps: 100000, cpu: 99.87, mem: 40.75, delay: 2512.26, loss: 0.0000 },
    { run: 16, protocol: 'EIGRP', acl: 1000, pps: 10000, cpu: 28.66, mem: 40.06, delay: 33.46, loss: 0.0000 },
    { run: 17, protocol: 'EIGRP', acl: 1000, pps: 50000, cpu: 99.99, mem: 42.93, delay: 50580.43, loss: 24.8650 },
    { run: 18, protocol: 'EIGRP', acl: 1000, pps: 100000, cpu: 100.00, mem: 42.93, delay: 53551.74, loss: 62.4365 }
];

let customHistory = [];
let chartInstance = null;
let activeMetric = 'delay'; // Options: 'delay', 'cpu', 'loss'

// Initialize Page
document.addEventListener('DOMContentLoaded', () => {
    // Start Live Clock
    setInterval(updateClock, 1000);
    updateClock();

    // Populate Factorial Table
    populateFactorialTable();

    // Initialize Chart
    initChart();

    // Set up Run Sim Event Listener
    document.getElementById('btn-run-sim').addEventListener('click', handleRunSimulation);

    // Set up Export CSV Event Listener
    document.getElementById('btn-export-csv').addEventListener('click', exportCSV);

    // Write boot message
    terminalWrite("PRTS // SYSTEM_ONLINE: Welcome Doctor. Core Router Sim module loaded.", "terminal-success-text");
    terminalWrite("Factorial dataset verified: 18 runs loaded successfully.", "terminal-accent-text");
});

// Update Header Clock
function updateClock() {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const timeStr = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
    document.getElementById('live-timer').textContent = timeStr;
}

// Populate Factorial Table
function populateFactorialTable() {
    const tbody = document.getElementById('factorial-table-body');
    tbody.innerHTML = '';
    
    FACTORIAL_DATA.forEach(row => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>#${String(row.run).padStart(2, '0')}</td>
            <td>${row.protocol}</td>
            <td>${row.acl}</td>
            <td>${row.pps.toLocaleString()}</td>
            <td>${row.cpu.toFixed(2)}%</td>
            <td>${row.mem.toFixed(2)}</td>
            <td>${row.delay.toLocaleString()}</td>
            <td>${row.loss.toFixed(4)}%</td>
        `;
        tbody.appendChild(tr);
    });
}

// Terminal Logging Functions
const consoleLogElement = document.getElementById('console-log');
function terminalWrite(text, className = '') {
    const line = document.createElement('div');
    line.className = 'terminal-line';
    
    const prompt = document.createElement('span');
    prompt.className = 'prompt-symbol';
    prompt.textContent = '>>';
    line.appendChild(prompt);

    const content = document.createElement('span');
    if (className) content.className = className;
    content.textContent = text;
    line.appendChild(content);

    consoleLogElement.appendChild(line);
    consoleLogElement.scrollTop = consoleLogElement.scrollHeight;
}

function clearTerminal() {
    consoleLogElement.innerHTML = '';
}

// Tab Navigation
window.switchTab = function(tabId) {
    document.querySelectorAll('.tab-btn').forEach(btn => {
        if (!btn.classList.contains('export-btn')) {
            btn.classList.remove('active');
        }
    });
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
    });

    const event = window.event;
    if (event) {
        event.target.classList.add('active');
    }
    document.getElementById(`tab-${tabId}`).classList.add('active');
};

// ==========================================================================
// Client-side Discrete Event Simulation Engine (Poisson Process, G/G/1 queue)
// ==========================================================================
function runSimulationJS(protocol, aclLines, pps, durationSeconds) {
    const durationUs = durationSeconds * 1000000;
    const meanInterArrival = 1000000.0 / pps;
    const baselineMem = protocol === 'OSPF' ? 80.0 : 40.0;
    const cpuBase = protocol === 'OSPF' ? 5.0 : 8.0;
    
    // CPU processing time per packet = protocol CPU + ACL delay (0.02 us per line)
    const cpuProcessingTime = cpuBase + (aclLines * 0.02);
    const packetSizeKb = 1.5;
    const bufferCapacity = 2000;
    
    let seed = 42;
    function random() {
        let x = Math.sin(seed++) * 10000;
        return x - Math.floor(x);
    }
    
    // Generate Arrivals
    let arrivals = [];
    let currArrival = 0;
    while (currArrival < durationUs) {
        let interArrival = -meanInterArrival * Math.log(1 - random());
        currArrival += interArrival;
        if (currArrival < durationUs) {
            arrivals.push(currArrival);
        }
    }
    
    const packetsArrived = arrivals.length;
    let packetsProcessed = 0;
    let packetsDropped = 0;
    let totalDelay = 0;
    let totalCpuBusyTime = 0;
    let cpuBusyUntil = 0;
    let currentQueueSize = 0;
    let integratedMemory = 0;
    let lastEventTime = 0;
    let maxMemory = baselineMem;
    
    let departures = [];
    
    function getMemory(qSize) {
        return baselineMem + (qSize * packetSizeKb) / 1024.0;
    }
    
    function updateMemory(time, qSize) {
        let timeDelta = time - lastEventTime;
        let mem = getMemory(qSize);
        integratedMemory += mem * timeDelta;
        maxMemory = Math.max(maxMemory, mem);
        lastEventTime = time;
    }
    
    for (let i = 0; i < arrivals.length; i++) {
        const arrTime = arrivals[i];
        
        // Process departures before this arrival
        while (departures.length > 0 && departures[0] <= arrTime) {
            const depTime = departures.shift();
            updateMemory(depTime, currentQueueSize);
            currentQueueSize--;
        }
        
        // Process the arrival
        updateMemory(arrTime, currentQueueSize);
        
        if (currentQueueSize < bufferCapacity) {
            currentQueueSize++;
            let startTime = Math.max(arrTime, cpuBusyUntil);
            let depTime = startTime + cpuProcessingTime;
            departures.push(depTime);
            cpuBusyUntil = depTime;
            totalDelay += (depTime - arrTime);
            packetsProcessed++;
            totalCpuBusyTime += cpuProcessingTime;
        } else {
            packetsDropped++;
        }
    }
    
    // Clear remaining departures
    while (departures.length > 0) {
        const depTime = departures.shift();
        updateMemory(depTime, currentQueueSize);
        currentQueueSize--;
    }
    
    // Final update to end of simulation
    updateMemory(durationUs, currentQueueSize);
    
    let cpuUtil = (totalCpuBusyTime / durationUs) * 100.0;
    cpuUtil = Math.min(100.0, cpuUtil);
    let avgMem = integratedMemory / durationUs;
    let avgDelay = packetsProcessed > 0 ? (totalDelay / packetsProcessed) : 0.0;
    let dropRate = packetsArrived > 0 ? (packetsDropped / packetsArrived) * 100.0 : 0.0;
    
    return {
        protocol,
        aclLines,
        pps,
        arrivals: packetsArrived,
        processed: packetsProcessed,
        dropped: packetsDropped,
        dropRate: parseFloat(dropRate.toFixed(4)),
        cpuUtil: parseFloat(cpuUtil.toFixed(2)),
        avgMem: parseFloat(avgMem.toFixed(2)),
        maxMem: parseFloat(maxMemory.toFixed(2)),
        avgDelay: parseFloat(avgDelay.toFixed(2))
    };
}

// Handle Running the Simulation from UI
function handleRunSimulation() {
    const protocol = document.getElementById('param-protocol').value;
    const aclLines = parseInt(document.getElementById('param-acl').value);
    
    // Check if custom PPS is specified
    const customPpsInput = document.getElementById('param-custom-pps').value;
    let pps = parseInt(document.getElementById('param-traffic').value === 'Low' ? 10000 : 
                       document.getElementById('param-traffic').value === 'Medium' ? 50000 : 100000);
    
    if (customPpsInput) {
        pps = parseInt(customPpsInput);
    }
    
    const duration = parseFloat(document.getElementById('param-duration').value);
    
    // Disable button during sim animation
    const btn = document.getElementById('btn-run-sim');
    btn.disabled = true;
    btn.querySelector('.btn-text').textContent = "RUNNING SIMULATION...";
    
    clearTerminal();
    terminalWrite(`INITIALIZING SIMULATOR...`, "terminal-accent-text");
    
    setTimeout(() => {
        terminalWrite(`CONFIG: Protocol=${protocol} | ACL=${aclLines} Lines | Traffic=${pps.toLocaleString()} PPS`);
        terminalWrite(`BUFFER: Capacity=2,000 packets (~3.0 MB queue capacity)`);
        terminalWrite(`SCHEDULING: Duration=${duration} seconds (${duration * 1000000} µs)`);
    }, 200);

    setTimeout(() => {
        terminalWrite(`GENERATING PACKET ARRIVAL TIMES (POISSON PROCESS)...`);
    }, 400);

    setTimeout(() => {
        // Run simulation
        const res = runSimulationJS(protocol, aclLines, pps, duration);
        
        terminalWrite(`EXECUTION COMPLETE. Analyzing statistics...`, "terminal-success-text");
        terminalWrite(`[STATS] Total packets arrived: ${res.arrivals.toLocaleString()}`);
        terminalWrite(`[STATS] Packets forwarded: ${res.processed.toLocaleString()}`);
        if (res.dropped > 0) {
            terminalWrite(`[STATS] BUFFER OVERFLOW: ${res.dropped.toLocaleString()} packets dropped!`, "terminal-error-text");
            terminalWrite(`[STATS] Packet loss rate: ${res.dropRate}%`, "terminal-error-text");
        } else {
            terminalWrite(`[STATS] Zero packet loss detected. Buffer stable.`, "terminal-success-text");
        }
        terminalWrite(`[STATS] CPU Utilization: ${res.cpuUtil}%`);
        terminalWrite(`[STATS] Average Delay: ${res.avgDelay} µs`);
        terminalWrite(`[STATS] Average Memory: ${res.avgMem} MB (Max: ${res.maxMem} MB)`);

        // Update UI Metrics
        updateMetricsUI(res);
        
        // Add to Custom History Table
        addToCustomHistory(res);

        // Enable button
        btn.disabled = false;
        btn.querySelector('.btn-text').textContent = "INITIALIZE & RUN SIMULATION";
    }, 800);
}

// Update UI Metrics Grid
function updateMetricsUI(res) {
    // CPU
    const cpuEl = document.getElementById('metric-cpu');
    const cpuLed = document.getElementById('led-cpu');
    const cpuDesc = document.getElementById('desc-cpu');
    cpuEl.innerHTML = `${res.cpuUtil.toFixed(2)}<span class="metric-unit">%</span>`;
    
    if (res.cpuUtil < 70) {
        cpuLed.className = "indicator-led status-ok";
        cpuDesc.textContent = "NOMINAL";
    } else if (res.cpuUtil < 99) {
        cpuLed.className = "indicator-led status-warn";
        cpuDesc.textContent = "HIGH LOAD";
    } else {
        cpuLed.className = "indicator-led status-error";
        cpuDesc.textContent = "SATURATED";
    }

    // Memory
    const memEl = document.getElementById('metric-mem');
    const memLed = document.getElementById('led-mem');
    const memDesc = document.getElementById('desc-mem');
    memEl.innerHTML = `${res.avgMem.toFixed(2)}<span class="metric-unit">MB</span>`;
    
    if (res.dropRate === 0) {
        memLed.className = "indicator-led status-ok";
        memDesc.textContent = "STABLE";
    } else {
        memLed.className = "indicator-led status-error";
        memDesc.textContent = `OVERFLOW (LOSS: ${res.dropRate.toFixed(2)}%)`;
    }

    // Delay
    const delayEl = document.getElementById('metric-delay');
    const delayLed = document.getElementById('led-delay');
    const delayDesc = document.getElementById('desc-delay');
    delayEl.innerHTML = `${res.avgDelay.toLocaleString()}<span class="metric-unit">µs</span>`;
    
    if (res.avgDelay < 50) {
        delayLed.className = "indicator-led status-ok";
        delayDesc.textContent = "OPTIMAL";
    } else if (res.avgDelay < 5000) {
        delayLed.className = "indicator-led status-warn";
        delayDesc.textContent = "CONGESTED";
    } else {
        delayLed.className = "indicator-led status-error";
        delayDesc.textContent = "HIGH LATENCY";
    }
}

// Add to Custom History Table
function addToCustomHistory(res) {
    const tbody = document.getElementById('custom-table-body');
    
    // Remove the "No custom simulations run yet" row if it's there
    if (customHistory.length === 0) {
        tbody.innerHTML = '';
    }
    
    const now = new Date();
    const timeStr = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')}`;
    
    customHistory.push(res);
    
    const tr = document.createElement('tr');
    tr.innerHTML = `
        <td>${timeStr}</td>
        <td>${res.protocol}</td>
        <td>${res.acl}</td>
        <td>${res.pps.toLocaleString()}</td>
        <td>${res.cpuUtil.toFixed(2)}%</td>
        <td>${res.avgMem.toFixed(2)}</td>
        <td>${res.avgDelay.toLocaleString()}</td>
        <td>${res.dropRate.toFixed(4)}%</td>
    `;
    
    tbody.insertBefore(tr, tbody.firstChild);
}

// ==========================================================================
// Chart.js Performance Graphs
// ==========================================================================
function initChart() {
    const ctx = document.getElementById('performanceChart').getContext('2d');
    
    // We want to show X-axis: PPS (10,000, 50,000, 100,000)
    // We have 6 lines: 
    // 1. OSPF, ACL 10
    // 2. OSPF, ACL 100
    // 3. OSPF, ACL 1000
    // 4. EIGRP, ACL 10
    // 5. EIGRP, ACL 100
    // 6. EIGRP, ACL 1000

    const datasets = getChartDatasets();

    chartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: ['10,000 PPS', '50,000 PPS', '100,000 PPS'],
            datasets: datasets
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'top',
                    labels: {
                        color: '#e6e4eb',
                        font: {
                            family: 'Barlow Condensed',
                            size: 11
                        },
                        boxWidth: 12
                    }
                },
                tooltip: {
                    mode: 'index',
                    intersect: false,
                    backgroundColor: '#151121',
                    titleColor: '#ff9f43',
                    bodyColor: '#e6e4eb',
                    borderColor: '#7f5af0',
                    borderWidth: 1,
                    titleFont: { family: 'Share Tech' },
                    bodyFont: { family: 'JetBrains Mono' }
                }
            },
            scales: {
                x: {
                    grid: {
                        color: 'rgba(127, 90, 240, 0.12)'
                    },
                    ticks: {
                        color: '#746f88',
                        font: { family: 'Barlow Condensed', size: 12 }
                    }
                },
                y: {
                    type: 'logarithmic', // Use logarithmic scale because delays and loss vary by orders of magnitude
                    grid: {
                        color: 'rgba(127, 90, 240, 0.12)'
                    },
                    ticks: {
                        color: '#746f88',
                        font: { family: 'JetBrains Mono', size: 10 },
                        callback: function(value) {
                            return value.toLocaleString();
                        }
                    },
                    title: {
                        display: true,
                        text: 'AVERAGE PACKET FORWARDING DELAY (µs)',
                        color: '#e6e4eb',
                        font: { family: 'Barlow Condensed', size: 12 }
                    }
                }
            }
        }
    });
}

function getChartDatasets() {
    // Filter FACTORIAL_DATA to create 6 series
    const configurations = [
        { protocol: 'OSPF', acl: 10, color: '#7f5af0', dash: [] },
        { protocol: 'OSPF', acl: 100, color: '#9e7cf4', dash: [4, 4] },
        { protocol: 'OSPF', acl: 1000, color: '#bfa5f9', dash: [2, 2] },
        { protocol: 'EIGRP', acl: 10, color: '#ff9f43', dash: [] },
        { protocol: 'EIGRP', acl: 100, color: '#ffb46e', dash: [4, 4] },
        { protocol: 'EIGRP', acl: 1000, color: '#ffd2a6', dash: [2, 2] }
    ];

    return configurations.map(config => {
        // Find the 3 data points (Low, Medium, High PPS)
        const pps10k = FACTORIAL_DATA.find(d => d.protocol === config.protocol && d.acl === config.acl && d.pps === 10000);
        const pps50k = FACTORIAL_DATA.find(d => d.protocol === config.protocol && d.acl === config.acl && d.pps === 50000);
        const pps100k = FACTORIAL_DATA.find(d => d.protocol === config.protocol && d.acl === config.acl && d.pps === 100000);

        const dataPoints = [
            pps10k ? pps10k.delay : 0,
            pps50k ? pps50k.delay : 0,
            pps100k ? pps100k.delay : 0
        ];

        return {
            label: `${config.protocol} (ACL: ${config.acl})`,
            data: dataPoints,
            borderColor: config.color,
            borderWidth: 2,
            borderDash: config.dash,
            fill: false,
            pointBackgroundColor: config.color,
            pointBorderColor: '#07050b',
            pointBorderWidth: 1.5,
            pointRadius: 4,
            pointHoverRadius: 6,
            tension: 0.1
        };
    });
}

// ==========================================================================
// CSV Data Export Functionality
// ==========================================================================
function exportCSV() {
    let csvContent = "data:text/csv;charset=utf-8,";
    
    // Headers
    csvContent += "Run,Protocol,ACL_Entries,Traffic_Rate_PPS,CPU_Utilization_Pct,Avg_Memory_MB,Avg_Delay_Microseconds,Packet_Loss_Rate_Pct\n";
    
    // Factorial Data
    FACTORIAL_DATA.forEach(row => {
        csvContent += `${row.run},${row.protocol},${row.acl},${row.pps},${row.cpu},${row.mem},${row.delay},${row.loss}\n`;
    });
    
    // Custom Data
    customHistory.forEach((row, index) => {
        csvContent += `Custom_${index+1},${row.protocol},${row.acl},${row.pps},${row.cpuUtil},${row.avgMem},${row.avgDelay},${row.dropRate}\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "router_performance_results.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    terminalWrite("CSV export triggered. Downloading 'router_performance_results.csv'...", "terminal-success-text");
}
