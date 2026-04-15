from pox.core import core
import pox.openflow.libopenflow_01 as of
from pox.lib.recoco import Timer
import requests
import time

log = core.getLogger()

class TrafficMonitor(object):

    def __init__(self):
        core.openflow.addListeners(self)
        #Tells POX:“Send me all OpenFlow events (like switch connect, stats reply)”
        self.connections = {}

        # Run every 5 seconds
        Timer(5, self.request_stats, recurring=True)

    def _handle_ConnectionUp(self, event):
        self.connections[event.dpid] = event.connection
        log.info(f"Switch connected: {event.dpid}")

    def request_stats(self):
        for conn in self.connections.values():
            conn.send(of.ofp_stats_request(body=of.ofp_flow_stats_request()))

    def _handle_FlowStatsReceived(self, event):
        for stat in event.stats:

            data = {
                "timestamp": time.time(),
                "packets": stat.packet_count,
                "bytes": stat.byte_count,
                "flow": str(stat.match)
            }

            log.info(f"Packets: {stat.packet_count}, Bytes: {stat.byte_count}")

            try:
                requests.post("http://127.0.0.1:5000/update", json=data)
            except:
                log.warning("Backend not running")

def launch():
    core.registerNew(TrafficMonitor)