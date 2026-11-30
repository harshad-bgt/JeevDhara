# JeevDhara Android App (Flutter)

Every Drop Carries Life.

## Backend API Configuration

The default development `API_BASE_URL` is set to `http://10.13.49.107:8000/api` in `lib/core/config/app_config.dart`.

You can change the backend IP **without modifying application code** in any of three ways:

1. **In-App (No Rebuild Required):** Tap the **Server icon** in the top-right of the **Login** or **Profile** screen, enter `http://<YOUR_PC_IPV4>:8000/api`, and tap **Save & Test**.
2. **CLI Flag at Build/Run Time:**
   ```bash
   flutter build apk --debug --dart-define=API_BASE_URL=http://<YOUR_PC_IPV4>:8000/api
   ```
3. **JSON Config File:** Copy `env.json.example` to `env.json`, edit `API_BASE_URL`, and run:
   ```bash
   flutter build apk --debug --dart-define-from-file=env.json
   ```

## Local Backend Startup

```powershell
cd ..\backend
.\venv\Scripts\python.exe -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```
