from flask import Flask, render_template, request, jsonify
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError
import json
import os

app = Flask(__name__)

@app.route("/")
def home():
    return render_template("index.html")

@app.route("/chat", methods=["POST"])
def chat():
    data = request.get_json(silent=True) or {}
    message = data.get("message", "").strip()

    if not message:
        return jsonify({"reply": "কিছু লিখো।"})

    api_key = os.environ.get("GEMINI_API_KEY")

    if not api_key:
        return jsonify({"reply": "API key পাওয়া যায়নি।"})

    url = (
        "https://generativelanguage.googleapis.com/v1beta/"
        "models/gemini-3.5-flash-lite:generateContent"
    )

    payload = {
        "contents": [{
            "parts": [{"text": message}]
        }],
        "systemInstruction": {
            "parts": [{
                "text": "তোমার নাম ERA। তুমি বাংলা ও ইংরেজিতে "
                        "সহজ ও সহায়ক উত্তর দেবে।"
            }]
        }
    }

    try:
        req = Request(
            url,
            data=json.dumps(payload).encode("utf-8"),
            headers={
                "Content-Type": "application/json",
                "x-goog-api-key": api_key
            },
            method="POST"
        )

        with urlopen(req, timeout=45) as response:
            result = json.loads(response.read().decode("utf-8"))

        reply = result["candidates"][0]["content"]["parts"][0]["text"]
        return jsonify({"reply": reply})

    except HTTPError as e:
        return jsonify({"reply": "Gemini API error: " + str(e.code)})

    except (URLError, TimeoutError):
        return jsonify({"reply": "Internet connection problem."})

    except Exception:
        return jsonify({"reply": "ERA উত্তর দিতে পারেনি। আবার চেষ্টা করো।"})


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=False)
