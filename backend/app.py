from flask import Flask, jsonify, request
import mysql.connector
from flask_cors import CORS
import os

app = Flask(__name__)
CORS(app, methods=['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'])

# Database connection configuration - supports environment variables for cloud deployment
db_config = {
    "host": os.getenv("DB_HOST", "localhost"),
    "user": os.getenv("DB_USER", "root"),
    "password": os.getenv("DB_PASSWORD", "Dutta12345@"),
    "database": os.getenv("DB_NAME", "satellite_db")
}

def get_db():
    """Get a fresh database connection"""
    return mysql.connector.connect(**db_config)

@app.route('/satellites', methods=['GET'])
def get_satellites():
    try:
        db = get_db()
        cursor = db.cursor(dictionary=True)
        cursor.execute("""
            SELECT s.satellite_id, s.name, s.type, s.status, s.launch_date, s.agency_id, sa.name AS agency
            FROM Satellite s
            JOIN Space_Agency sa ON s.agency_id = sa.agency_id
        """)
        result = cursor.fetchall()
        cursor.close()
        db.close()
        return jsonify(result)
    except Exception as e:
        print(f"Error getting satellites: {str(e)}")
        return jsonify({"error": str(e)}), 500


@app.route('/orbits', methods=['GET'])
def get_orbits():
    try:
        db = get_db()
        cursor = db.cursor(dictionary=True)
        cursor.execute("""
            SELECT s.name, o.orbit_type, o.altitude_km
            FROM Satellite s
            JOIN Orbit o ON s.satellite_id = o.satellite_id
        """)
        result = cursor.fetchall()
        cursor.close()
        db.close()
        return jsonify(result)
    except Exception as e:
        print(f"Error getting orbits: {str(e)}")
        return jsonify({"error": str(e)}), 500

@app.route('/satellite', methods=['POST'])
def add_satellite():
    try:
        db = get_db()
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
        cursor.close()
        db.close()
        return jsonify({"message": "Satellite added successfully"}), 201
    except Exception as e:
        print(f"Error adding satellite: {str(e)}")
        try:
            db.rollback()
        except:
            pass
        return jsonify({"error": str(e)}), 500
    finally:
        try:
            db.close()
        except:
            pass


@app.route('/satellite/<int:satellite_id>', methods=['PUT'])
def update_satellite(satellite_id):
    try:
        db = get_db()
        data = request.json
        cursor = db.cursor()

        query = """
        UPDATE Satellite
        SET name = %s, type = %s, launch_date = %s, status = %s, agency_id = %s
        WHERE satellite_id = %s
        """

        cursor.execute(query, (
            data['name'],
            data['type'],
            data['launch_date'],
            data['status'],
            data['agency_id'],
            satellite_id
        ))

        db.commit()
        cursor.close()
        db.close()
        return jsonify({"message": "Satellite updated successfully"}), 200
    except Exception as e:
        print(f"Error updating satellite: {str(e)}")
        try:
            db.rollback()
        except:
            pass
        return jsonify({"error": str(e)}), 500
    finally:
        try:
            db.close()
        except:
            pass


@app.route('/satellite/<int:satellite_id>', methods=['DELETE'])
def delete_satellite(satellite_id):
    print(f"\n=== DELETE REQUEST for satellite_id: {satellite_id} ===")
    db = None
    try:
        db = get_db()
        print(f"Database connection established")
        
        cursor = db.cursor()
        print(f"Cursor created")

        # First, check if satellite exists
        cursor.execute("SELECT satellite_id FROM Satellite WHERE satellite_id = %s", (satellite_id,))
        if not cursor.fetchone():
            print(f"Satellite {satellite_id} not found")
            return jsonify({"error": f"Satellite {satellite_id} not found"}), 404

        # Delete related orbit records first
        print(f"Attempting to delete orbits for satellite {satellite_id}")
        cursor.execute("DELETE FROM Orbit WHERE satellite_id = %s", (satellite_id,))
        orbit_deleted = cursor.rowcount
        print(f"Deleted {orbit_deleted} orbit records")
        
        # Then delete satellite
        print(f"Attempting to delete satellite {satellite_id}")
        cursor.execute("DELETE FROM Satellite WHERE satellite_id = %s", (satellite_id,))
        sat_deleted = cursor.rowcount
        print(f"Deleted {sat_deleted} satellite records")

        db.commit()
        print(f"Database commit successful")
        
        cursor.close()
        db.close()
        
        print(f"=== DELETE SUCCESSFUL ===\n")
        return jsonify({"message": f"Satellite deleted successfully (deleted {sat_deleted} satellite, {orbit_deleted} orbits)"}), 200
        
    except Exception as e:
        print(f"ERROR in delete_satellite: {type(e).__name__}: {str(e)}")
        print(f"Full error details: {repr(e)}")
        if db:
            try:
                db.rollback()
                print("Rollback successful")
            except Exception as rollback_err:
                print(f"Rollback error: {str(rollback_err)}")
        return jsonify({"error": str(e)}), 500
    finally:
        if db:
            try:
                db.close()
                print("Database connection closed")
            except Exception as close_err:
                print(f"Error closing connection: {str(close_err)}")


@app.route('/query/<type>')
def run_query(type):
    try:
        db = get_db()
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
        cursor.close()
        db.close()
        return jsonify(data)
    except Exception as e:
        print(f"Error running query: {str(e)}")
        return jsonify({"error": str(e)}), 500
    finally:
        try:
            db.close()
        except:
            pass

@app.route('/dashboard', methods=['GET'])
def dashboard():
    try:
        db = get_db()
        cursor = db.cursor(dictionary=True)

        cursor.execute("SELECT COUNT(*) AS total FROM Satellite")
        total = cursor.fetchone()['total']

        cursor.execute("SELECT status, COUNT(*) as count FROM Satellite GROUP BY status")
        status_data = cursor.fetchall()

        cursor.execute("""
            SELECT orbit_type, COUNT(*) as count
            FROM Orbit
            GROUP BY orbit_type
        """)
        orbit_data = cursor.fetchall()

        cursor.execute("""
            SELECT sa.name, COUNT(*) as count
            FROM Satellite s
            JOIN Space_Agency sa ON s.agency_id = sa.agency_id
            GROUP BY sa.name
        """)
        agency_data = cursor.fetchall()

        cursor.close()
        db.close()

        return jsonify({
            "total": total,
            "status": status_data,
            "orbit": orbit_data,
            "agency": agency_data
        })
    except Exception as e:
        print(f"Error getting dashboard: {str(e)}")
        return jsonify({"error": str(e)}), 500
    finally:
        try:
            db.close()
        except:
            pass

if __name__ == '__main__':
    port = int(os.getenv("PORT", 5001))
    debug_mode = os.getenv("DEBUG", "False") == "True"
    app.run(debug=debug_mode, port=port, host='0.0.0.0')