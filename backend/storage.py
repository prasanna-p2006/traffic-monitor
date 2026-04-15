stats_data = []
last_data = {}

def add_stat(data):
    global last_data

    flow = data["flow"]

    # If first time seeing this flow
    if flow not in last_data:
        last_data[flow] = data
        return

    prev = last_data[flow]

    # Calculate differences
    packet_rate = data["packets"] - prev["packets"]
    byte_rate = data["bytes"] - prev["bytes"]

    processed = {
        "timestamp": data["timestamp"],
        "packet_rate": packet_rate,
        "byte_rate": byte_rate,
        "flow": flow
    }

    stats_data.append(processed)

    last_data[flow] = data


def get_stats():
    return stats_data