# VolunteerHub - Quick Setup Guide

## 🚀 One-Command Setup (Recommended)

This method uses Docker to run everything automatically - no manual installation needed!

### Prerequisites
- **Docker Desktop** (includes Docker & Docker Compose)
  - Windows/Mac: https://www.docker.com/products/docker-desktop
  - Linux: https://docs.docker.com/engine/install/

### Setup Steps

#### For Windows:
1. Extract the zip file
2. Double-click `setup.bat`
3. Wait for containers to build and start
4. Open browser to http://localhost:3000

#### For Mac/Linux:
1. Extract the zip file
2. Open terminal in the project folder
3. Run: `chmod +x setup.sh && ./setup.sh`
4. Open browser to http://localhost:3000

### That's it! 🎉

The application will be running at:
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:8001
- **API Docs**: http://localhost:8001/docs

### Managing the Application

**To stop:**
```bash
docker-compose down
```

**To restart:**
```bash
docker-compose up -d
```

**To view logs:**
```bash
docker-compose logs -f
```

**To completely remove (including database):**
```bash
docker-compose down -v
```

---

## 📋 Manual Setup (Without Docker)

If you prefer to run without Docker:

### Prerequisites
- Python 3.11+
- Node.js 18+
- MongoDB (running locally or remote)
- Yarn package manager

### Backend Setup

1. Navigate to backend:
```bash
cd backend
```

2. Create virtual environment:
```bash
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
```

3. Install dependencies:
```bash
pip install -r requirements.txt
```

4. Update `.env` file with your MongoDB URL:
```env
MONGO_URL="mongodb://localhost:27017"
DB_NAME="volunteer_management"
SECRET_KEY="your-secret-key-here"
CORS_ORIGINS="*"
```

5. Start backend:
```bash
uvicorn server:app --reload --host 0.0.0.0 --port 8001
```

### Frontend Setup

1. Open new terminal and navigate to frontend:
```bash
cd frontend
```

2. Install dependencies:
```bash
yarn install
```

3. Update `.env` file:
```env
REACT_APP_BACKEND_URL=http://localhost:8001
```

4. Start frontend:
```bash
yarn start
```

### Access Application

Open browser to http://localhost:3000

---

## 👤 First Time Usage

### Create Admin Account
1. Click "Register" tab
2. Enter email and password
3. Select "Admin" role
4. Click "Create Account"

### Create Volunteer Account
1. Logout (or use incognito window)
2. Click "Register" tab
3. Enter different email and password
4. Select "Volunteer" role
5. Click "Create Account"

### Admin Features
- Create projects
- View all volunteers
- Approve/reject volunteer hours
- Send communications
- View reports and analytics

### Volunteer Features
- Update profile (skills, availability)
- View assigned projects
- Log volunteer hours
- View messages from admin
- Track hour approval status

---

## 🆘 Troubleshooting

### Port Already in Use

If ports 3000, 8001, or 27017 are already in use:

**Option 1**: Stop the conflicting service

**Option 2**: Change ports in `docker-compose.yml`:
```yaml
ports:
  - "3001:3000"  # Use port 3001 instead
```

### Docker Issues

**Error: Cannot connect to Docker daemon**
- Make sure Docker Desktop is running
- Restart Docker Desktop

**Error: Permission denied**
- Linux: Run with `sudo` or add user to docker group

### Application Issues

**Backend won't start**
- Check MongoDB is running: `docker ps`
- View backend logs: `docker-compose logs backend`

**Frontend shows connection error**
- Verify backend is running: http://localhost:8001
- Check REACT_APP_BACKEND_URL in frontend/.env

**Database issues**
- Reset database: `docker-compose down -v && docker-compose up -d`

---

## 📞 Support

For issues or questions:
1. Check logs: `docker-compose logs`
2. Review PROJECT_README.md for detailed documentation
3. Ensure all prerequisites are installed

---

## 🎯 Quick Reference

| Command | Description |
|---------|-------------|
| `docker-compose up -d` | Start application |
| `docker-compose down` | Stop application |
| `docker-compose logs -f` | View logs |
| `docker-compose restart` | Restart all services |
| `docker-compose ps` | Check status |

**Default Credentials**: None - create your own during registration

**Database**: MongoDB (auto-created)

**Data Persistence**: Database data is stored in Docker volume and persists between restarts