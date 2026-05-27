const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

mongoose.connect("mongodb+srv://20235133:mkdenhovl@cluster0.96vfaby.mongodb.net/it4409")
    .then(() => console.log("Connected"))
    .catch((err) => console.error(err));

const UserSchema = new mongoose.Schema({
    name: { type: String, required: true, minlength: 2 },
    age: { type: Number, required: true, min: 0 },
    email: { type: String, required: true, match: /^\S+@\S+\.\S+$/ },
    address: { type: String }
});
const User = mongoose.model("User", UserSchema);

app.get("/api/users", async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 5;
        const search = req.query.search || "";
        const filter = search ? {
            $or: [
                { name: { $regex: search, $options: "i" } },
                { email: { $regex: search, $options: "i" } },
                { address: { $regex: search, $options: "i" } }
            ]
        } : {};
        const skip = (page - 1) * limit;
        const [users, total] = await Promise.all([
            User.find(filter).skip(skip).limit(limit),
            User.countDocuments(filter)
        ]);
        res.json({ page, limit, total, totalPages: Math.ceil(total / limit), data: users });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post("/api/users", async (req, res) => {
    try {
        const existing = await User.findOne({ email: req.body.email });
        if (existing) return res.status(400).json({ error: "Email đã tồn tại" });
        const newUser = await User.create(req.body);
        res.status(201).json({ message: "Thành công", data: newUser });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

app.put("/api/users/:id", async (req, res) => {
    try {
        const existing = await User.findOne({ email: req.body.email, _id: { $ne: req.params.id } });
        if (existing) return res.status(400).json({ error: "Email đã bị trùng" });
        const updated = await User.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
        if (!updated) return res.status(404).json({ error: "Không tìm thấy" });
        res.json({ message: "Cập nhật thành công", data: updated });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

app.delete("/api/users/:id", async (req, res) => {
    try {
        const deleted = await User.findByIdAndDelete(req.params.id);
        if (!deleted) return res.status(404).json({ error: "Không tìm thấy" });
        res.json({ message: "Đã xóa" });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

app.listen(3001);