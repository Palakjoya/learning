// import express from "express";
// import nodemailer from "nodemailer";
// import dotenv from "dotenv";
// import cors from "cors";

// dotenv.config();

// const app = express();
// app.use(express.json());
// app.use(cors());

// app.post("/sendmail", async (req, res) => {
//   try {
//     const { name, email, contact, service } = req.body;
//     const transporter = nodemailer.createTransport({
//       service: "gmail",
//       auth: {
//         user: process.env.EMAIL_USER,
//         pass: process.env.EMAIL_PASSWORD,
//       },
//     });

//     const mailOptions = {
//       from: process.env.EMAIL_USER,
//       to: process.env.EMAIL_USER, // Ya EMAIL_OTHER, sirf ek rakhein
//       subject: "New Form Submission",
//       text: `
//             New Enquiry Received:
//             Name:${name},
//             Email:${email},
//             Contact:${contact},
//             Service:${service}
//             `,
//     };
//     await transporter.sendMail(mailOptions);

//     res.send("Email Send Succesfully");
//   } catch (error) {
//     console.log(error);
//     res.send("something went wrong");
//   }
// });

// app.listen(5000);







import express from "express";
import nodemailer from "nodemailer";
import dotenv from "dotenv";
import cors from "cors";

dotenv.config();

const app = express();

// Increase limit to match your frontend image/large data needs
app.use(express.json({ limit: "50mb" })); 
app.use(cors());

app.post("/sendmail", async (req, res) => {
  try {
    const { name, email, contact, service, message } = req.body;

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD, // Use your 16-character App Password here
      },
    });

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: process.env.EMAIL_USER, 
      subject: `New Enquiry: ${service} from ${name}`,
      text: `
        You have a new message from your Smart Student website:

        Name: ${name}
        Email: ${email}
        Contact: ${contact}
        Service: ${service}

        Message:
        ${message}
      `,
    };

    await transporter.sendMail(mailOptions);
    // Use status(200) so axios knows it's a success
    res.status(200).send("Email Sent Successfully");
    
  } catch (error) {
    console.error("🔴 Mail Error:", error);
    res.status(500).send("Internal Server Error: Could not send mail.");
  }
});

const PORT = 5000;
app.listen(PORT, () => {
  console.log(`🚀 Mail Server running on port ${PORT}`);
});