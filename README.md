# CodeDoctor AI – Intelligent Code Analysis & Debugging Platform

CodeDoctor AI is a web-based static code analysis platform that helps developers identify common programming issues, understand code quality, and receive actionable improvement recommendations.

It currently supports **Python and Java**.

## Features

- **Python and Java Analysis:** Analyze source code for common programming issues.
- **Issue Detection:** Identify unused imports, duplicate code, deeply nested code, excessive method arguments, and other code quality problems.
- **Maintainability Score:** Get an estimated score based on detected issue severity.
- **Severity Classification:** Findings are categorized as High, Medium, or Low.
- **Fix Suggestions:** Receive explanations and recommendations for detected issues.
- **Fix Recommendations:** View original code and suggested improvements without automatically modifying the source.
- **Code Quality Dashboard:** View analysis statistics, severity breakdowns, and language comparisons.
- **Analysis History:** Review previously saved analysis results.
- **PDF Reports:** Download analysis reports containing findings and recommendations.

## Technology Stack

### Frontend
- React
- TypeScript
- Vite
- CSS
- Lucide React
- jsPDF

### Backend
- Python
- FastAPI
- SQLAlchemy
- Pydantic
- SQLite
- Pytest

## Project Structure

```text
CodeDoctor-AI/
├── backend/
│   ├── main.py
│   ├── analyzer.py
│   ├── requirements.txt
│   └── tests/
├── frontend/
│   ├── src/
│   │   ├── App.tsx
│   │   └── App.css
│   ├── package.json
│   └── index.html
├── docs/
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

- Python 3.10 or later
- Node.js and npm
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/SAI-CHARAN-REDDY-07/CodeDoctor-AI.git
cd CodeDoctor-AI
```

### 2. Set Up the Backend

```bash
cd backend

python -m venv venv
source venv/bin/activate

pip install -r requirements.txt
```

Start the backend:

```bash
python -m uvicorn main:app --reload
```

Backend URL: `http://127.0.0.1:8000`

API documentation: `http://127.0.0.1:8000/docs`

### 3. Set Up the Frontend

Open another terminal:

```bash
cd CodeDoctor-AI/frontend

npm install
npm run dev
```

Open the local frontend URL displayed by Vite, usually:

`http://localhost:5173`

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | Application status |
| GET | `/api/health` | Backend health check |
| POST | `/api/analyses` | Analyze submitted source code |
| GET | `/api/analyses` | Retrieve analysis history |

## Running Tests

From the project root:

```bash
cd backend
source venv/bin/activate
python -m pytest -v
```

## How It Works

1. The user selects Python or Java.
2. Source code is submitted through the frontend.
3. The FastAPI backend analyzes the code using static analysis techniques.
4. Detected issues are classified by severity.
5. The platform calculates an estimated maintainability score.
6. Fix suggestions and recommendations are generated.
7. Results can be saved in analysis history and exported as PDF reports.

## Important Note

CodeDoctor AI performs static analysis. Submitted source code is analyzed without being executed.

Fix recommendations are advisory and do not automatically modify the original source code.

The maintainability score is an estimated project-specific metric based on detected findings, not an industry-standard measurement.

## Future Improvements

- More advanced Java parsing
- Additional static analysis rules
- User-confirmed automatic code fixes
- Improved analysis accuracy
- Enhanced reporting and visualization
- Public deployment

## Author

**Sai Charan Reddy**

B.Tech – Computer Science and Engineering

## License

This project is currently developed as an academic and portfolio project.
