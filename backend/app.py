from flask import Flask, jsonify, request
import mysql.connector
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

db = mysql.connector.connect(
    host="localhost",
    user="root",
    password="Dutta12345@",
    database="satellite_db"
)

# ----------------------------
# 1. Get all satellites
# ----------------------------
@app.route('/satellites', methods=['GET'])
def get_satellites():
    cursor = db.cursor(dictionary=True)
    cursor.execute("""
        SELECT s.satellite_id, s.name, s.type, s.status, sa.name AS agency
        FROM Satellite s
        JOIN Space_Agency sa ON s.agency_id = sa.agency_id
    """)
    return jsonify(cursor.fetchall())

# ----------------------------
# 2. Get orbit data
# ----------------------------
@app.route('/orbits', methods=['GET'])
def get_orbits():
    cursor = db.cursor(dictionary=True)
    cursor.execute("""
        SELECT s.name, o.orbit_type, o.altitude_km
        FROM Satellite s
        JOIN Orbit o ON s.satellite_id = o.satellite_id
    """)
    return jsonify(cursor.fetchall())

# ----------------------------
# 3. Add new satellite
# ----------------------------
@app.route('/satellite', methods=['POST'])
def add_satellite():
    data = request.json
    cursor = db.cursor()

    query = """
    INSERT INTO Satellite (name, type, launch_date, status, agency_id)
    VALUES (%s, %s, %s, %s, %s)
    """

    cursor.execute(query, (
        data['name'],
        data['type'],
        data['launch_date'],
        data['status'],
        data['agency_id']
    ))

    db.commit()
    return jsonify({"message": "Satellite added successfully"})


@app.route('/query/<type>')
def run_query(type):
    cursor = db.cursor(dictionary=True)

    if type == "status":
        cursor.execute("SELECT status, COUNT(*) as count FROM Satellite GROUP BY status")

    elif type == "orbit":
        cursor.execute("SELECT orbit_type, COUNT(*) as count FROM Orbit GROUP BY orbit_type")

    elif type == "agency":
        cursor.execute("""
            SELECT sa.name, COUNT(*) as count
            FROM Satellite s
            JOIN Space_Agency sa ON s.agency_id = sa.agency_id
            GROUP BY sa.name
        """)

    data = cursor.fetchall()
    return jsonify(data)

@app.route('/dashboard', methods=['GET'])
def dashboard():
    cursor = db.cursor(dictionary=True)

    # Total satellites
    cursor.execute("SELECT COUNT(*) AS total FROM Satellite")
    total = cursor.fetchone()['total']

    # Status
    cursor.execute("SELECT status, COUNT(*) as count FROM Satellite GROUP BY status")
    status_data = cursor.fetchall()

    # Orbit distribution
    cursor.execute("""
        SELECT orbit_type, COUNT(*) as count
        FROM Orbit
        GROUP BY orbit_type
    """)
    orbit_data = cursor.fetchall()

    # Agency distribution
    cursor.execute("""
        SELECT sa.name, COUNT(*) as count
        FROM Satellite s
        JOIN Space_Agency sa ON s.agency_id = sa.agency_id
        GROUP BY sa.name
    """)
    agency_data = cursor.fetchall()

    return jsonify({
        "total": total,
        "status": status_data,
        "orbit": orbit_data,
        "agency": agency_data
    })
# ----------------------------
# Run server
# ----------------------------
if __name__ == '__main__':
    app.run(debug=True, port=5001)