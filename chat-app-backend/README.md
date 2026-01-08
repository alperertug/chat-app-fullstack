# Real-Time Chat Application 🚀

A modern real-time chat application. Users can enjoy instant messaging, friend management, and interactive notifications.

![chat](https://github.com/user-attachments/assets/3ba75706-dbfa-43ce-bc52-fe6dc5f81950)

## 🌟 Key Features

### **User Management**
- 📝 JWT-based registration/login system
- 🔐 Secure authentication with password hashing

### **Smart Friend Management**
- 🔍 Real-time friend search (via search bar)
- 📨 Send/cancel friend requests
- 🔔 Instant notifications for request tracking
- ✅ Accept or reject friend requests

### **Chat Experience**
- 💬 Real-time messaging (Socket.IO)
- 🟢 Online status indicators
- ⏱ Last seen tracking
- 📚 Chat history archiving

### **User-Friendly Interface**
- 📱 Responsive design (Mobile-friendly)
- 🎨 Modern UI with Tailwind CSS
- ✨ Interactive notification system

## 🛠 Technologies

**Frontend:**
- Next.js (React Framework)
- Tailwind CSS
- Socket.IO Client
- JWT Authentication

**Backend:**
- Node.js & Express.js
- MongoDB & Mongoose
- Socket.IO Server
- Bcrypt & JSON Web Tokens

**Tools:**
- Axios (HTTP Client)
- React Icons
- Vercel (Deployment)

## 🚀 Installation

### **Backend Setup**
```bash
cd backend
npm install
# Create a .env file (See example below)
npx nodemon src/server.js

```
.env Example:
```bash
MONGODB_URI=mongodb://localhost:27017/chatdb
JWT_SECRET=your_jwt_secret_key
PORT=5000
```
Frontend Setup
```bash
cd frontend
npm install
# Create a .env.local file
npm run dev
```
.env.local Example:
```bash
NEXT_PUBLIC_API_URL=http://localhost:5000
NEXT_PUBLIC_SOCKET_URL=http://localhost:5000
```
📸 Screenshots

Register Page:
![register](https://github.com/user-attachments/assets/a612ae32-bec9-4eda-bfb8-404a21601b4f)
Login Page:
![login](https://github.com/user-attachments/assets/af496a2b-ceae-497b-8926-56aa81a596b2)
Home Page

Search:
![search](https://github.com/user-attachments/assets/6d934e96-98fe-4f74-94a4-72e1e0026a08)
Sending friend request:
![sendRequest](https://github.com/user-attachments/assets/44ab1f7e-fd73-46f3-8a2a-cdb382e9a40f)
Request notification:
![requestNotification](https://github.com/user-attachments/assets/d8eb6805-397c-4f13-9c46-4d1cbe071ab2)
Friend list:
![friendList](https://github.com/user-attachments/assets/c5e8cbfd-c1ce-4f57-be72-30b0b06ace78)
Chat window:
![chat](https://github.com/user-attachments/assets/3ba75706-dbfa-43ce-bc52-fe6dc5f81950)

![mobileChatList](https://github.com/user-attachments/assets/10ba38c7-61ed-46e7-b36a-17dc54eceba8)
![mobileChatWindow](https://github.com/user-attachments/assets/f28bfbf6-e02a-439a-8877-76e72538cbdf)

🤝 Contributing
Fork the repository

Create a new branch: git checkout -b feature/awesome-feature

Commit your changes: git commit -m 'Add awesome feature'

Push to the branch: git push origin feature/awesome-feature

Open a Pull Request

📜 License

MIT License - See [MIT License](LICENSE) for details.
