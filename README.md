# OptiCore // Core Router Performance Simulator

OptiCore is a professional-grade, Python-based discrete-event simulation (DES) prototype designed to model, analyze, and optimize core router performance under varying operational loads and configurations. 

To make the simulation results accessible and interactive, the project features a **Tactical Web Dashboard** styled with an industrial sci-fi "Arknights" (Rhodes Island) UI theme. The dashboard includes a fully functional, client-side mirror of the simulation engine, enabling real-time experimentation, visualization, and data export directly in the browser.

---

## 1. Project Overview & Objectives

In modern telecommunication networks, core routers must process millions of packets per second while managing routing protocol overhead, access control list (ACL) filtering, and memory buffering. OptiCore provides a mathematical and computational framework to investigate:
1.  **Protocol Trade-offs**: How memory-heavy protocols with low CPU overhead (e.g., OSPF) compare against memory-light protocols with higher CPU overhead (e.g., EIGRP).
2.  **Security Overhead**: The linear performance degradation caused by sequential ACL packet inspections.
3.  **Congestion and Buffer Limits**: The point at which queueing delays explode and buffer overflows trigger packet drops.

The system performs a **3-Factor Full Factorial Experiment** (18 distinct configurations) to generate data suitable for Multiple Linear Regression (MLR) analysis in statistical packages like Minitab or SPSS.

---

## 2. System Architecture

The simulation models the internal architecture of a core router using a queueing-theoretic model (specifically a **G/G/1/K queue** with Poisson arrivals, deterministic service times, and a finite buffer):

```mermaid
graph TD
    A[Packet Generator // Poisson Process] -->|Packet Arrival| B{Buffer Capacity Check}
    B -->|Queue < 2000 Packets| C[Memory Buffer // FIFO Queue]
    B -->|Queue >= 2000 Packets| D[Packet Drop // Buffer Overflow]
    C -->|Next Packet| E[CPU Queue // Resource]
    E -->|1. Routing Protocol Calculation| F[CPU Processing]
    F -->|2. Linear ACL Inspection| F
    F -->|Processing Complete| G[Packet Forwarded]
    F -->|Update Memory Stats| H[Time-Weighted Memory Tracker]
```

### Hardware Components Modeled:
*   **CPU (Processor)**: Modeled as a single-server resource. It processes packets sequentially in a First-In, First-Out (FIFO) order.
*   **Memory Buffer (RAM)**: Modeled as a finite queue with a capacity of **2,000 packets**. Memory consumption is calculated dynamically as a baseline protocol memory plus a queue-occupancy memory ($1.5 \text{ KB}$ per packet).

---

## 3. Mathematical & Logic Specification

### A. Traffic Generation (Poisson Process)
Packet arrivals are modeled as a Poisson process where the time between consecutive arrivals ($t$) is an independent, exponentially distributed random variable:
$$f(t; \lambda) = \lambda e^{-\lambda t}$$
where $\lambda$ is the traffic rate in Packets Per Second (PPS). The mean inter-arrival time ($\mu$) in microseconds is:
$$\mu = \frac{10^6}{\lambda}$$
To generate these times in the simulation, we use the inverse transform sampling method:
$$t = -\mu \ln(1 - U) \quad \text{where } U \sim \text{Uniform}(0, 1)$$

*   **Low Traffic**: 10,000 PPS ($\mu = 100 \text{ µs}$)
*   **Medium Traffic**: 50,000 PPS ($\mu = 20 \text{ µs}$)
*   **High Traffic**: 100,000 PPS ($\mu = 10 \text{ µs}$)

### B. CPU Processing Delay
The total CPU time ($T_p$) required to forward a single packet is deterministic:
$$T_p = T_{\text{protocol}} + T_{\text{ACL}}$$

1.  **Routing Protocol Overhead ($T_{\text{protocol}}$)**:
    *   **OSPF**: $5.0 \text{ µs}$ (complex routing table lookup, lower per-packet CPU calculations).
    *   **EIGRP**: $8.0 \text{ µs}$ (Dijkstra vs DUAL; EIGRP requires slightly more CPU processing per packet).
2.  **ACL Filtering Overhead ($T_{\text{ACL}}$)**:
    *   Models a linear top-down scan of ACL rules. Delay scales linearly with the number of rules ($N_{\text{ACL}}$) at a rate of $0.02 \text{ µs}$ per line:
        $$T_{\text{ACL}} = N_{\text{ACL}} \times 0.02 \text{ µs}$$
        *   **10 lines**: $0.2 \text{ µs}$
        *   **100 lines**: $2.0 \text{ µs}$
        *   **1000 lines**: $20.0 \text{ µs}$

### C. Dynamic Memory Model
Total memory usage at any timestamp $t$ is modeled as:
$$M(t) = M_{\text{baseline}} + \frac{L_q(t) \times 1.5 \text{ KB}}{1024} \text{ MB}$$
where $M_{\text{baseline}}$ is the memory footprint of the routing table (OSPF = $80 \text{ MB}$, EIGRP = $40 \text{ MB}$), and $L_q(t)$ is the number of packets currently waiting in the buffer.

---

## 4. How to Use the Software

This project can be utilized in two ways: running the command-line Python simulation to generate raw data, or using the web dashboard for interactive analysis.

### Option A: Running the Python Simulation (CLI)

#### 1. Setup the Environment
Make sure you have Python 3.8+ installed. Navigate to the project directory and install the required dependencies:
```bash
pip install -r requirements.txt
```

#### 2. Run the Script
Execute the full-factorial experiment script:
```bash
python opticore_sim.py
```

#### 3. Output
*   **Console Log**: The script will print the configuration and live results for each of the 18 runs (CPU utilization, average packet forwarding delay, and packet drops).
*   **CSV Generation**: A file named `router_performance_results.csv` will be created in the same folder.

---

### Option B: Using the Tactical Web Dashboard (GUI)

The dashboard allows you to visualize the full-factorial results and run custom, real-time simulations.

#### 1. Start the Local Server
To avoid local browser file-security (`file://`) restrictions, start a lightweight web server. Since you have Python installed, run the following command in the project directory:
```bash
python -m http.server 8082
```

#### 2. Open the Dashboard
Open your web browser and navigate to:
```
http://localhost:8082
```

#### 3. Interacting with the UI:
1.  **System Header**: Shows the live system clock and connection status.
2.  **Control Panel (Left)**: 
    *   Select the **Routing Protocol**, **ACL Entries**, and **Traffic Rate** presets.
    *   *(Optional)* Enter a **Custom Traffic Rate** in the PPS input box and adjust the **Simulation Time** (in seconds).
    *   Click **INITIALIZE & RUN SIMULATION**.
3.  **System Console**: Watch the CRT terminal boot, generate Poisson packet arrivals, process them, and output live execution logs.
4.  **Metrics Grid**: View the resulting **CPU Utilization**, **Average Memory**, and **Average Forwarding Delay** instantly. Status LEDs will change color based on the load (Green = Stable, Orange = Congested, Red = Saturated/Packet Loss).
5.  **Performance Charts**: View the logarithmic line graph plotting the 18-run experimental data. You can hover over data points to see exact numbers.
6.  **Data Matrix (Bottom)**: 
    *   The **18-Run Full Factorial** tab displays the baseline experimental matrix.
    *   The **Custom Run History** tab automatically logs every custom simulation you run during your session.
7.  **Exporting Data**: Click **EXPORT CSV** to download a unified CSV file containing the baseline experiment and your custom runs.

---

## 5. Statistical Analysis Guide (Minitab / SPSS)

The generated `router_performance_results.csv` is designed to be imported directly into statistical software for **Multiple Linear Regression (MLR)**.

### Model Formulation
To analyze the impact of the independent factors on the router's performance, set up the following regression model:
$$Y = \beta_0 + \beta_1 X_1 + \beta_2 X_2 + \beta_3 X_3 + \epsilon$$

*   **Dependent Variables ($Y$):**
    *   $Y_1$: `CPU_Utilization_Pct` (%)
    *   $Y_2$: `Avg_Delay_Microseconds` (µs)
    *   $Y_3$: `Avg_Memory_MB` (MB)
*   **Independent Predictors ($X$):**
    *   $X_1$: `Protocol` (Categorical. In SPSS/Minitab, dummy-code this: OSPF = 0, EIGRP = 1)
    *   $X_2$: `ACL_Entries` (Continuous: 10, 100, 1000)
    *   $X_3$: `PPS` (Continuous: 10000, 50000, 100000)

### Key Regression Insights to Expect:
1.  **ACL Entries ($X_2$)**: Will show a highly significant positive coefficient ($\beta_2 > 0$) for both CPU utilization and delay, confirming the linear processing tax of security rules.
2.  **Traffic Rate ($X_3$)**: At high rates, the relationship with Delay becomes highly non-linear due to queueing theory physics (the Pollaczek-Khinchine formula dictates that queueing delay explodes asymptotically as CPU utilization approaches 100%).
3.  **Protocol ($X_1$)**:
    *   In the **Memory** regression, OSPF will have a positive coefficient, reflecting its higher baseline.
    *   In the **CPU/Delay** regressions, EIGRP will have a positive coefficient, reflecting its higher per-packet processing overhead.
