# OptiCore Core Router Simulation Prototype

OptiCore is a Python-based discrete-event simulation prototype built using the `simpy` library. It simulates and analyzes a core router's performance under varying operational loads. The project also includes an interactive, premium web dashboard styled with an industrial sci-fi "Arknights" UI motif to visualize the simulation results.

---

## 1. Mathematical & Hardware Modeling Logic

The simulation models the router as a **single-server queueing system (G/G/1)** with a finite buffer. The hardware components and experimental factors are modeled mathematically as follows:

### A. Packet Arrival Model (Traffic Rate)
Packet arrivals are modeled as a **Poisson Process** (independent, memoryless arrivals). The inter-arrival times between packets ($t$) are exponentially distributed:
$$f(t; \lambda) = \lambda e^{-\lambda t}$$
where $\lambda$ is the arrival rate in Packets Per Second (PPS).

In the simulation, the mean inter-arrival time ($\mu$) in microseconds is calculated as:
$$\mu = \frac{10^6}{\lambda} \text{ microseconds}$$

Each individual inter-arrival time is sampled using the inverse transform method:
$$t = -\mu \ln(1 - U)$$
where $U$ is a uniform random variable drawn from the interval $[0, 1)$.

The traffic rates are defined as:
*   **Low**: 10,000 PPS ($\mu = 100 \text{ µs}$)
*   **Medium**: 50,000 PPS ($\mu = 20 \text{ µs}$)
*   **High**: 100,000 PPS ($\mu = 10 \text{ µs}$)

### B. CPU Processing & Queueing Model
The CPU is modeled as a SimPy `Resource` with a capacity of 1, meaning it processes one packet at a time. Packets are processed in First-In, First-Out (FIFO) order.

The total CPU processing time ($T_p$) for a single packet is deterministic and represents the sum of routing calculations and Access Control List (ACL) inspection:
$$T_p = T_{\text{protocol}} + T_{\text{ACL}}$$

1.  **Routing Protocol Overhead ($T_{\text{protocol}}$)**:
    *   **OSPF**: $5.0 \text{ µs}$ per packet (assumes a highly optimized SPF lookup but requires a larger memory footprint).
    *   **EIGRP**: $8.0 \text{ µs}$ per packet (slightly higher CPU overhead due to DUAL route computations but requires less memory).
2.  **ACL Delay ($T_{\text{ACL}}$)**:
    *   Models the linear scan of ACL lines. The delay scales linearly with the number of ACL entries:
        $$T_{\text{ACL}} = N_{\text{ACL}} \times 0.02 \text{ µs}$$
        *   **10 lines**: $0.2 \text{ µs}$ delay
        *   **100 lines**: $2.0 \text{ µs}$ delay
        *   **1000 lines**: $20.0 \text{ µs}$ delay

### C. Memory Buffer Model
The router has a finite buffer capacity of $N_{\text{max}} = 2,000$ packets.
*   If a packet arrives and the current queue size $L_q(t) < N_{\text{max}}$, it enters the buffer.
*   If $L_q(t) \ge N_{\text{max}}$, the buffer overflows and the packet is dropped (Packet Loss).

The total memory utilization $M(t)$ in Megabytes (MB) is modeled dynamically:
$$M(t) = M_{\text{baseline}} + \frac{L_q(t) \times S_{\text{packet}}}{1024}$$
where:
*   $M_{\text{baseline}}$ is the memory overhead of the routing protocol:
    *   **OSPF**: $80.0 \text{ MB}$
    *   **EIGRP**: $40.0 \text{ MB}$
*   $S_{\text{packet}}$ is the average packet size, assumed to be $1.5 \text{ KB}$ (1500 bytes).
*   $L_q(t)$ is the current number of packets in the buffer.

### D. Response Variables (Outputs)
At the end of the simulation, the following responses are calculated:
1.  **CPU Utilization ($\rho$)**: The percentage of simulation time the CPU was busy.
    $$\rho = \left( \frac{\sum T_p}{T_{\text{sim}}} \right) \times 100\%$$
2.  **Average Memory Utilization ($\bar{M}$)**: The time-weighted average of memory usage.
    $$\bar{M} = \frac{1}{T_{\text{sim}}} \int_{0}^{T_{\text{sim}}} M(t) dt$$
3.  **Average Forwarding Delay ($D$)**: The average total time a packet spends in the system (queuing delay + CPU processing time).
    $$D = \frac{\sum (t_{\text{departure}} - t_{\text{arrival}})}{N_{\text{processed}}}$$
4.  **Packet Loss Rate ($P_{\text{loss}}$)**:
    $$P_{\text{loss}} = \left( \frac{N_{\text{dropped}}}{N_{\text{arrived}}} \right) \times 100\%$$

---

## 2. Project Directory Structure

```
OptiCore/
│
├── opticore_sim.py                  # Python SimPy simulation script
├── requirements.txt                 # Python dependencies
├── router_performance_results.csv   # Exported full-factorial results
│
├── index.html                       # Tactical Web Dashboard (HTML5)
├── index.css                        # Arknights UI styling (Vanilla CSS)
├── index.js                         # Interactive dashboard & JS sim engine
└── README.md                        # Project documentation (this file)
```

---

## 3. How to Execute the Python Simulation

### Prerequisites
Ensure you have Python 3.8+ installed.

### Setup and Installation
1.  Open your terminal in the `OptiCore` directory.
2.  Install the required data-science and simulation libraries:
    ```bash
    pip install -r requirements.txt
    ```

### Running the Simulation
Execute the script to run the 18-run full-factorial experiment:
```bash
python opticore_sim.py
```

Upon execution, the script will:
1.  Iterate through all 18 combinations of Protocol (OSPF, EIGRP), ACL entries (10, 100, 1000), and Traffic Rates (Low, Medium, High).
2.  Print a progress log to the console showing real-time CPU utilization, average packet delay, and packet drop counts.
3.  Export the complete dataset to `router_performance_results.csv`.

---

## 4. How to Interpret the CSV Output

The exported `router_performance_results.csv` contains the following columns:

| Column Name | Data Type | Description |
| :--- | :--- | :--- |
| `Protocol` | Text (OSPF/EIGRP) | The routing protocol (Independent Factor 1) |
| `ACL_Entries` | Integer (10/100/1000) | Number of ACL lines (Independent Factor 2) |
| `Traffic_Rate` | Text (Low/Medium/High) | Background traffic rate preset (Independent Factor 3) |
| `PPS` | Integer | Packets Per Second corresponding to the traffic rate |
| `Arrivals` | Integer | Total number of packets generated during the simulation |
| `Processed` | Integer | Total number of packets successfully forwarded |
| `Dropped` | Integer | Total number of packets dropped due to buffer overflow |
| `Drop_Rate_Pct` | Float (%) | Percentage of dropped packets ($P_{\text{loss}}$) |
| `CPU_Utilization_Pct`| Float (%) | Average CPU utilization ($\rho$) |
| `Avg_Memory_MB` | Float (MB) | Time-weighted average memory usage ($\bar{M}$) |
| `Max_Memory_MB` | Float (MB) | Peak memory usage recorded during the run |
| `Avg_Delay_Microseconds` | Float (µs) | Average forwarding delay ($D$) |

### Statistical Analysis Guidance (Minitab / SPSS)
This CSV file is formatted with a single header row and flat data rows, making it directly compatible with statistical software.

#### Multiple Linear Regression (MLR)
To analyze the impact of the factors on router performance, set up the regression equations:
$$Y = \beta_0 + \beta_1 X_1 + \beta_2 X_2 + \beta_3 X_3 + \epsilon$$

Where:
*   **Predictors ($X$):**
    *   $X_1$: `Protocol` (Dummy coded: OSPF = 0, EIGRP = 1)
    *   $X_2$: `ACL_Entries` (Continuous: 10, 100, 1000)
    *   $X_3$: `PPS` (Continuous: 10000, 50000, 100000)
*   **Response Variables ($Y$):**
    *   $Y_1$: `CPU_Utilization_Pct`
    *   $Y_2$: `Avg_Delay_Microseconds`
    *   $Y_3$: `Avg_Memory_MB`

#### Key Insights from Results:
1.  **Congestion and Queueing (Runs 7, 8, 16, 17):** At High traffic rates with 1000 ACL entries, the CPU processing time ($25 \text{ µs}$ for OSPF, $28 \text{ µs}$ for EIGRP) exceeds the packet inter-arrival time ($10 \text{ µs}$). This causes the queue to saturate, leading to 100% CPU utilization, extremely high average forwarding delays ($>40,000 \text{ µs}$ due to buffering), and significant packet loss ($>50\%$).
2.  **OSPF vs. EIGRP Trade-off:** OSPF maintains a higher memory baseline ($80 \text{ MB}$) but achieves lower forwarding delays under high traffic with low-to-medium ACL entries. EIGRP operates with a lower memory baseline ($40 \text{ MB}$) but experiences higher CPU utilization and delays under similar conditions due to its higher per-packet CPU overhead.
