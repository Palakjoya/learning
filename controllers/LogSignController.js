// import bcrypt from "bcrypt";
// import jwt from "jsonwebtoken";
// import User from "../models/LogSignModel.js";
// import cloudinary from "../utils/cloudinary.js";
// import dotenv from "dotenv";
// dotenv.config();

// // ✅ REGISTER (No changes here, kept as you provided)
// export const register = async (req, res) => {
//   try {
//     const { name, email, password } = req.body;
//     const existingUser = await User.findOne({ email });
//     if (existingUser) return res.status(400).json({ message: "User already exists" });

//     const hashedPassword = await bcrypt.hash(password, 10);
//     await User.create({ name, email, password: hashedPassword });

//     res.json({ success: true, message: "User registered successfully" });
//   } catch (err) {
//     res.status(500).json({ message: "Server error" });
//   }
// };

// // ✅ LOGIN (No changes here, kept as you provided)
// export const login = async (req, res) => {
//   try {
//     const { email, password } = req.body;
//     const user = await User.findOne({ email });
//     if (!user) return res.status(400).json({ message: "User not found" });

//     const isMatch = await bcrypt.compare(password, user.password);
//     if (!isMatch) return res.status(400).json({ message: "Wrong password" });

//     const token = jwt.sign(
//       { id: user._id },
//       process.env.secret_key,
//       { expiresIn: "1d" }
//     );

//     res.json({
//       success: true,
//       message: "login successfully",
//       token,
//       user: {
//         id: user._id, 
//         name: user.name,
//         email: user.email,
//         profilePic: user.profilePic || ""
//       }
//     });
//   } catch (err) {
//     res.status(500).json({ message: "Server error" });
//   }
// };

// // ✅ UPDATE PROFILE (Added Error Handling & Validation)
// export const updateProfile = async (req, res) => {
//     // 👇 Ye do lines add karein check karne ke liye
//     console.log("--- DEBUG START ---");
//     console.log("FRONTEND SE FILE AAYI:", req.file); 
//     console.log("FRONTEND SE DATA AAYA:", req.body);
//     console.log("--- DEBUG END ---");

//     try {
//         const { userId, name, email } = req.body;
//     if (!userId || userId === "null") {
//       return res.status(400).json({ success: false, message: "User ID missing from request" });
//     }

//     let updateData = {};
//     if (name) updateData.name = name;
//     if (email) updateData.email = email;

//     // 2. Handle File Upload
//     if (req.file) {
//       try {
//         const uploadPromise = new Promise((resolve, reject) => {
//           const stream = cloudinary.uploader.upload_stream(
//             { folder: "user_profiles" },
//             (error, result) => {
//               if (result) resolve(result.secure_url);
//               else reject(error);
//             }
//           );
//           stream.end(req.file.buffer);
//         });
//         updateData.profilePic = await uploadPromise;
//       } catch (cloudinaryError) {
//         console.error("Cloudinary Error:", cloudinaryError);
//         return res.status(500).json({ success: false, message: "Cloudinary upload failed" });
//       }
//     }

//     // 3. Update Database
//     const user = await User.findByIdAndUpdate(
//       userId, 
//       { $set: updateData }, 
//       { new: true, runValidators: true }
//     );

//     if (!user) {
//       return res.status(404).json({ success: false, message: "User not found in database" });
//     }

//     res.json({ 
//       success: true, 
//       message: "Profile updated!",
//       user: {
//         id: user._id,
//         name: user.name,
//         email: user.email,
//         profilePic: user.profilePic
//       } 
//     });

//   } catch (error) {
//     console.error("Update Controller Error:", error);
//     res.status(500).json({ success: false, message: "Internal server error during update" });
//   }
// };










import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import User from "../models/LogSignModel.js";
import cloudinary from "../utils/cloudinary.js";
import dotenv from "dotenv";
dotenv.config();

// ✅ REGISTER
export const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    const existingUser = await User.findOne({ email });
    if (existingUser) return res.status(400).json({ message: "User already exists" });

    const hashedPassword = await bcrypt.hash(password, 10);
    await User.create({ name, email, password: hashedPassword });

    res.json({ success: true, message: "User registered successfully" });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// ✅ LOGIN
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: "User not found" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: "Wrong password" });

    const token = jwt.sign(
      { id: user._id },
      process.env.secret_key,
      { expiresIn: "1d" }
    );

    res.json({
      success: true,
      message: "login successfully",
      token,
      user: {
        id: user._id, 
        name: user.name,
        email: user.email,
        profilePic: user.profilePic || ""
      }
    });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// ✅ SOCIAL LOGIN SUCCESS (NextAuth replacement logic)
export const socialLoginSuccess = (req, res) => {
  if (req.user) {
    // JWT Token generate karein
    const token = jwt.sign(
      { id: req.user._id }, 
      process.env.secret_key, 
      { expiresIn: '24h' }
    );
    
    // Frontend (Vite) dashboard par redirect karein token ke saath
    res.redirect(`http://localhost:5173/dashboard?token=${token}`);
  } else {
    res.status(401).json({ message: "Social Login Failed" });
  }
};

// ✅ UPDATE PROFILE
export const updateProfile = async (req, res) => {
  console.log("--- DEBUG START ---");
  console.log("FRONTEND SE FILE AAYI:", req.file); 
  console.log("FRONTEND SE DATA AAYA:", req.body);
  console.log("--- DEBUG END ---");

  try {
    const { userId, name, email } = req.body;
    
    // Validating User ID
    if (!userId || userId === "null" || userId === "undefined") {
      return res.status(400).json({ success: false, message: "User ID missing from request" });
    }

    let updateData = {};
    if (name) updateData.name = name;
    if (email) updateData.email = email;

    // Handle File Upload to Cloudinary
    if (req.file) {
      try {
        const uploadPromise = new Promise((resolve, reject) => {
          const stream = cloudinary.uploader.upload_stream(
            { folder: "user_profiles" },
            (error, result) => {
              if (result) resolve(result.secure_url);
              else reject(error);
            }
          );
          stream.end(req.file.buffer);
        });
        updateData.profilePic = await uploadPromise;
      } catch (cloudinaryError) {
        console.error("Cloudinary Error:", cloudinaryError);
        return res.status(500).json({ success: false, message: "Cloudinary upload failed" });
      }
    }

    // Update Database
    const user = await User.findByIdAndUpdate(
      userId, 
      { $set: updateData }, 
      { new: true, runValidators: true }
    ).select("-password"); // Password ko response mein mat bhejna

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found in database" });
    }

    res.json({ 
      success: true, 
      message: "Profile updated successfully!",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        profilePic: user.profilePic
      } 
    });

  } catch (error) {
    console.error("Update Controller Error:", error);
    res.status(500).json({ success: false, message: "Internal server error during update" });
  }
};