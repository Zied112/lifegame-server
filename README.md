# LifeGame API Server

A Node.js REST API server for the LifeGame Flutter application, built with Express.js and MongoDB.

## 🚀 Features

- **RESTful API** with full CRUD operations
- **MongoDB** integration with Mongoose ODM
- **JWT Authentication** for secure access
- **Input Validation** with express-validator
- **Rate Limiting** and security middleware
- **MVC Architecture** for clean code organization
- **Comprehensive Error Handling**
- **API Documentation** with detailed endpoints

## 📋 Prerequisites

- Node.js (v16 or higher)
- MongoDB (local or cloud instance)
- npm or yarn package manager

## 🛠️ Installation

1. **Clone and navigate to server directory:**
   ```bash
   cd "Life Game/server"
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Set up environment variables:**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` file with your configuration:
   ```env
   PORT=3000
   NODE_ENV=development
   MONGODB_URI=mongodb://localhost:27017/lifegame
   FRONTEND_URL=http://localhost:7357
   JWT_SECRET=your-super-secret-jwt-key-here
   JWT_EXPIRES_IN=7d
   BCRYPT_ROUNDS=12
   ```

4. **Start MongoDB** (if running locally):
   ```bash
   mongod
   ```

5. **Start the server:**
   ```bash
   # Development mode with auto-restart
   npm run dev
   
   # Production mode
   npm start
   ```

## 📡 API Endpoints

### 🔐 Authentication
- `POST /api/users/guest` - Create guest user

### 👤 User Management
- `GET /api/users/profile` - Get user profile
- `PUT /api/users/profile` - Update user profile
- `POST /api/users/add-xp` - Add XP to user
- `POST /api/users/add-gold` - Add gold to user
- `POST /api/users/spend-gold` - Spend user gold
- `PUT /api/users/health` - Update user health
- `PUT /api/users/mana` - Update user mana
- `GET /api/users/stats` - Get user statistics

### 🎯 Quest Management
- `GET /api/quests` - Get all quests
- `POST /api/quests` - Create new quest
- `GET /api/quests/:id` - Get single quest
- `PUT /api/quests/:id` - Update quest
- `DELETE /api/quests/:id` - Delete quest
- `PUT /api/quests/:id/progress` - Update quest progress
- `POST /api/quests/:id/complete` - Complete quest
- `POST /api/quests/:id/reset` - Reset recurring quest
- `GET /api/quests/stats` - Get quest statistics

### 🎨 Skill Management
- `GET /api/skills` - Get all skills
- `POST /api/skills` - Create new skill
- `GET /api/skills/:id` - Get single skill
- `PUT /api/skills/:id` - Update skill
- `DELETE /api/skills/:id` - Delete skill
- `POST /api/skills/:id/practice` - Add practice session
- `GET /api/skills/:id/practice` - Get practice history
- `GET /api/skills/category/:category` - Get skills by category
- `GET /api/skills/top` - Get top skills
- `GET /api/skills/recent` - Get recently practiced skills
- `GET /api/skills/stats` - Get skill statistics

### 🏆 Reward Management
- `GET /api/rewards` - Get all rewards
- `POST /api/rewards` - Create new reward
- `GET /api/rewards/:id` - Get single reward
- `PUT /api/rewards/:id` - Update reward
- `DELETE /api/rewards/:id` - Delete reward
- `GET /api/rewards/system` - Get system rewards
- `GET /api/rewards/user` - Get user rewards
- `GET /api/rewards/purchased` - Get purchased rewards
- `POST /api/rewards/:id/purchase` - Purchase reward
- `POST /api/rewards/:id/apply` - Apply reward effects
- `POST /api/rewards/init-system` - Initialize system rewards
- `GET /api/rewards/stats` - Get reward statistics

### 🔍 Health Check
- `GET /api/health` - Server health status

## 📝 Request/Response Format

### Authentication
Include JWT token in requests:
```
Authorization: Bearer <your-jwt-token>
```

### Standard Response Format
```json
{
  "success": true,
  "message": "Operation successful",
  "data": { ... },
  "count": 10
}
```

### Error Response Format
```json
{
  "success": false,
  "message": "Error description",
  "errors": [ ... ]
}
```

## 🎮 Game Features Integration

### System Rewards
The server automatically creates and manages system rewards:
- **2x XP Boost** - Double XP for next 3 quests
- **3x XP Boost** - Triple XP for next 2 quests  
- **2x Gold Boost** - Double gold for next 5 quests
- **Mega Boost** - 2x XP & Gold for next 3 quests

### Quest Categories
- `fitness` - Physical activities and exercise
- `learning` - Educational and skill development
- `productivity` - Work and task completion
- `social` - Social interactions and relationships
- `creativity` - Creative projects and hobbies
- `health` - Health and wellness activities
- `finance` - Financial management
- `personal` - Personal development

### Skill Categories
- `programming` - Software development
- `languages` - Language learning
- `fitness` - Physical fitness
- `music` - Musical instruments and theory
- `art` - Visual arts and design
- `cooking` - Culinary skills
- `writing` - Writing and communication
- `other` - Other skills

## 🔒 Security Features

- **JWT Authentication** for secure API access
- **Rate Limiting** to prevent abuse
- **Input Validation** for all endpoints
- **CORS Protection** for cross-origin requests
- **Helmet.js** for security headers
- **Password Hashing** with bcrypt

## 🚀 Deployment

### Local Development
```bash
npm run dev
```

### Production
```bash
npm start
```

### Environment Variables
Make sure to set appropriate values for production:
- Use a strong `JWT_SECRET`
- Set `NODE_ENV=production`
- Configure proper `MONGODB_URI`
- Set correct `FRONTEND_URL`

## 📊 Database Schema

### User Model
- Profile information (name, email, avatar)
- Game stats (level, XP, gold, health, mana)
- Achievements and custom stats

### Quest Model
- Quest details (title, description, category)
- Progress tracking and completion
- Rewards and difficulty settings
- Recurring quest support

### Skill Model
- Skill information and categorization
- Practice session tracking
- Level progression and XP
- Streak and milestone tracking

### Reward Model
- Reward details and effects
- System vs user rewards
- Purchase and application tracking
- Rarity and cost management

## 🐛 Troubleshooting

### Common Issues

1. **MongoDB Connection Error**
   - Ensure MongoDB is running
   - Check connection string in `.env`
   - Verify network connectivity

2. **JWT Token Invalid**
   - Check token format in Authorization header
   - Verify JWT_SECRET matches between requests
   - Ensure token hasn't expired

3. **Validation Errors**
   - Check request body format
   - Verify required fields are present
   - Ensure data types match expectations

### Logging
The server logs important events and errors to the console. Check logs for detailed error information.

## 📄 License

This project is licensed under the MIT License.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📞 Support

For issues and questions:
- Check the troubleshooting section
- Review API documentation
- Create an issue in the repository
