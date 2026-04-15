# 🚀 SDN Traffic Monitoring System using Mininet & POX

## 📌 Problem Statement

This project implements a Software Defined Networking (SDN) based traffic monitoring system using Mininet and POX controller. The system collects real-time network statistics and visualizes them using a web-based dashboard.

---

## 🎯 Objectives

* Monitor network traffic in real-time
* Collect flow statistics (packets & bytes)
* Detect congestion in network
* Display results in an interactive dashboard

---

## 🧠 System Architecture

Mininet → POX Controller → Flask Backend → React Dashboard

---

## ⚙️ Technologies Used

* Mininet (Network Simulation)
* POX Controller (SDN Control Logic)
* Flask (Backend API)
* React + Vite (Frontend Dashboard)

---

## 🚀 Setup & Execution

### 1. Start Backend

cd traffic-monitor
source venv/bin/activate
cd backend
python app.py

---

### 2. Start POX Controller

cd ~/pox
./pox.py forwarding.l2_learning misc.traffic_monitor

---

### 3. Start Mininet

sudo mn -c
sudo mn --topo single,4 --controller remote

Then run:
h1 ping h2 &
h2 ping h3 &
h3 ping h4 &
h4 ping h1 &

---

### 4. Start Frontend

cd traffic-monitor/dashboard
npm install
npm run dev

Open:
http://localhost:5173

---

## 📊 Expected Output

* Real-time traffic graphs
* Flow statistics (packets & bytes)
* Top talkers
* Congestion alerts

---

## 🧪 Test Scenarios

### 1. Normal Traffic

* Single ping → low traffic → no congestion

### 2. Heavy Traffic

* Multiple pings → high traffic → congestion detected

---

## 📸 Proof of Execution

### 🔹 Mininet Output

(Insert screenshot here)

### 🔹 Backend API Output

(Insert /stats screenshot)

### 🔹 Dashboard Output

(Insert dashboard screenshot)

---

## 📈 Observations

* Packet count increases with traffic
* Byte count represents total data transferred
* Congestion detected at high packet rates

---

## 🧠 Conclusion

This project demonstrates SDN-based traffic monitoring using Mininet and POX. It successfully collects flow statistics and visualizes network behavior in real time.

---

## 👤 Author

Prasanna P
