const {Router} = require('express');
const authController = require('../controllers/auth.controller');
const authUser = require('../middlewares/auth.middleware');
const authRouter = Router();
// const app = express();
// app.use(express.json()); 
// require the auth routes
// const authRouter = require("./routes/auth.routes");
// app.use("/api/auth", authRouter);
/* @route POST /api/auth/register 
@desc Register a new user
@access Public
*/
authRouter.get("/register", (req, res) => {
    res.json({ message: 'Use POST /register or POST /api/auth/register to create a user' });
});

authRouter.get("/login", (req, res) => {
    res.json({ message: 'Use POST /login or POST /api/auth/login to log in' });
});

authRouter.get("/get-me", authUser, authController.getMeController);

authRouter.get("/logout", authController.logoutUserController);
authRouter.post("/register", authController.registerUserController);
authRouter.post("/login", authController.loginUserController);
module.exports = authRouter;
