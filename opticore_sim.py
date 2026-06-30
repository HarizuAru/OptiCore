import simpy
import pandas as pd
import numpy as np
import os

# Simulation Parameters
SIM_DURATION = 1000000.0  # 1 second in microseconds (1,000,000 µs)
RANDOM_SEED = 42
PACKET_SIZE_KB = 1.5      # Average packet size (1500 bytes)
BUFFER_CAPACITY = 2000    # Maximum number of packets the memory buffer can hold

# Experimental Factors
PROTOCOLS = {
    'OSPF': {'baseline_mem_mb': 80.0, 'cpu_routing_us': 5.0},
    'EIGRP': {'baseline_mem_mb': 40.0, 'cpu_routing_us': 8.0}
}

ACL_ENTRIES_LIST = [10, 100, 1000]  # Number of ACL lines

TRAFFIC_RATES = {
    'Low': 10000,      # 10,000 PPS (Packets Per Second)
    'Medium': 50000,   # 50,000 PPS
    'High': 100000     # 100,000 PPS
}

class CoreRouterSim:
    def __init__(self, env, protocol_name, acl_entries, traffic_rate_pps):
        self.env = env
        self.protocol_name = protocol_name
        self.protocol_config = PROTOCOLS[protocol_name]
        self.acl_entries = acl_entries
        self.traffic_rate_pps = traffic_rate_pps
        
        # Calculate mean inter-arrival time in microseconds
        # PPS = packets/sec. 1 sec = 1,000,000 microseconds.
        # Inter-arrival = 1,000,000 / PPS
        self.mean_inter_arrival = 1000000.0 / traffic_rate_pps
        
        # CPU processing time per packet = protocol CPU + ACL delay (0.02 us per line)
        self.cpu_processing_time = self.protocol_config['cpu_routing_us'] + (self.acl_entries * 0.02)
        
        # SimPy Resource (CPU)
        self.cpu = simpy.Resource(env, capacity=1)
        
        # Simulation Statistics
        self.packets_arrived = 0
        self.packets_processed = 0
        self.packets_dropped = 0
        self.total_delay = 0.0
        
        # Time-weighted tracking variables
        self.total_cpu_busy_time = 0.0
        self.cpu_busy_start = None
        
        # Memory tracking
        self.integrated_memory = 0.0
        self.last_memory_update_time = 0.0
        self.current_queue_len = 0
        self.max_memory = self.protocol_config['baseline_mem_mb']
        
    def get_current_memory(self):
        # Memory = Baseline + (Queue size * packet size in MB)
        queue_mem_mb = (self.current_queue_len * PACKET_SIZE_KB) / 1024.0
        return self.protocol_config['baseline_mem_mb'] + queue_mem_mb
        
    def update_memory_stats(self):
        current_time = self.env.now
        time_delta = current_time - self.last_memory_update_time
        current_mem = self.get_current_memory()
        
        self.integrated_memory += current_mem * time_delta
        self.max_memory = max(self.max_memory, current_mem)
        self.last_memory_update_time = current_time

    def packet_generator(self):
        prng = np.random.RandomState(RANDOM_SEED)
        while True:
            # Exponentially distributed inter-arrival times (Poisson process)
            yield self.env.timeout(prng.exponential(self.mean_inter_arrival))
            self.packets_arrived += 1
            
            # Check if memory buffer can hold the packet
            if self.current_queue_len < BUFFER_CAPACITY:
                self.update_memory_stats()
                self.current_queue_len += 1
                self.update_memory_stats()
                
                # Start packet processing process
                self.env.process(self.process_packet(self.env.now))
            else:
                self.packets_dropped += 1

    def process_packet(self, arrival_time):
        # Request CPU resource
        request = self.cpu.request()
        yield request
        
        # Start processing
        start_processing_time = self.env.now
        
        # Track CPU busy time
        yield self.env.timeout(self.cpu_processing_time)
        
        # End processing - release CPU and update queue size
        self.update_memory_stats()
        self.current_queue_len -= 1
        self.update_memory_stats()
        
        self.cpu.release(request)
        
        # Record statistics
        self.packets_processed += 1
        self.total_cpu_busy_time += self.cpu_processing_time
        
        delay = self.env.now - arrival_time
        self.total_delay += delay

def run_simulation(protocol, acl, rate_name, rate_pps):
    env = simpy.Environment()
    sim = CoreRouterSim(env, protocol, acl, rate_pps)
    
    # Start packet generator process
    env.process(sim.packet_generator())
    
    # Run the simulation for the specified duration
    env.run(until=SIM_DURATION)
    
    # Finalize time-weighted memory tracking up to the end of simulation
    sim.update_memory_stats()
    
    # Calculate responses
    total_time = env.now
    
    # CPU Utilization
    # Busy time is capped at total simulation time
    cpu_util = (sim.total_cpu_busy_time / total_time) * 100.0
    cpu_util = min(100.0, cpu_util)
    
    # Average Memory Utilization (time-weighted average)
    avg_mem = sim.integrated_memory / total_time
    
    # Average Forwarding Delay (in microseconds)
    avg_delay = (sim.total_delay / sim.packets_processed) if sim.packets_processed > 0 else 0.0
    
    # Packet Drop Rate
    drop_rate = (sim.packets_dropped / sim.packets_arrived) * 100.0 if sim.packets_arrived > 0 else 0.0
    
    return {
        'Protocol': protocol,
        'ACL_Entries': acl,
        'Traffic_Rate': rate_name,
        'PPS': rate_pps,
        'Arrivals': sim.packets_arrived,
        'Processed': sim.packets_processed,
        'Dropped': sim.packets_dropped,
        'Drop_Rate_Pct': round(drop_rate, 4),
        'CPU_Utilization_Pct': round(cpu_util, 2),
        'Avg_Memory_MB': round(avg_mem, 2),
        'Max_Memory_MB': round(sim.max_memory, 2),
        'Avg_Delay_Microseconds': round(avg_delay, 2)
    }

def main():
    print("=" * 60)
    print("      OPTICORE CORE ROUTER DISCRETE-EVENT SIMULATION")
    print("=" * 60)
    print(f"Simulating {SIM_DURATION/1000000.0} seconds of router operation ({SIM_DURATION} µs)")
    print(f"Buffer Capacity: {BUFFER_CAPACITY} packets")
    print("Running Full Factorial Experiment (2 x 3 x 3 = 18 configurations)...")
    print("-" * 60)
    
    results = []
    
    for protocol in PROTOCOLS.keys():
        for acl in ACL_ENTRIES_LIST:
            for rate_name, rate_pps in TRAFFIC_RATES.items():
                print(f"Running: Protocol={protocol:<5} | ACL={acl:<4} | Traffic={rate_name:<6} ({rate_pps:>6} PPS) ... ", end="")
                res = run_simulation(protocol, acl, rate_name, rate_pps)
                results.append(res)
                print(f"Done. CPU={res['CPU_Utilization_Pct']:>6.2f}% | Delay={res['Avg_Delay_Microseconds']:>8.2f} µs | Drops={res['Dropped']}")
                
    df = pd.DataFrame(results)
    
    # Save to CSV
    csv_path = 'router_performance_results.csv'
    df.to_csv(csv_path, index=False)
    
    print("-" * 60)
    print(f"Simulation complete. Results exported to: {os.path.abspath(csv_path)}")
    print("=" * 60)
    print("\nSummary of Results:")
    print(df[['Protocol', 'ACL_Entries', 'Traffic_Rate', 'CPU_Utilization_Pct', 'Avg_Memory_MB', 'Avg_Delay_Microseconds', 'Drop_Rate_Pct']])

if __name__ == "__main__":
    main()
