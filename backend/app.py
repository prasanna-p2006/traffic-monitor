from flask import Flask, jsonify, request
from flask_cors import CORS
from storage import add_stat, get_stats

app = Flask(__name__)
CORS(app)

@app.route('/')
def home():
    return "Backend Running"

@app.route('/update', methods=['POST'])
def update():
    data = request.json
    add_stat(data)
    return {"status": "ok"}

@app.route('/stats', methods=['GET'])
def stats():
    return jsonify(get_stats())

if __name__ == "__main__":
    app.run(port=5000, debug=True)