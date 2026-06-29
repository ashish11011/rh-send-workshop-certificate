import { generateAndUploadCertificate } from "./GenerateAndUploadCertificate.js";
import { sendCertificateEmail } from "./SendCertificateEmail.js";

const SENDER_EMAIL = "no-reply@rhhealthcaresimulation.com";

import { Pool } from "pg";
import dotenv from "dotenv";
dotenv.config();

// ── PostgreSQL Pool ──────────────────────────────────────────────────────────
const db = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const { rows } = await db.query(
  `SELECT id, name, email FROM workshop_registration
   WHERE workshop_id = $1 AND payment_status = $2`,
  ["b4f95ab7-9ae7-46f8-8dac-bb6d299b3ec0", "completed"],
);

const participants = rows.map((row) => ({
  id: row.id,
  name: row.name,
  slug:
    row.name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-") + row.id,
  email: row.email,
}));

// const participants = [
//   {
//     id: "1",
//     name: "Mohit Kumar",
//     email: "mv7500614353@gmail.com",
//     slug: "mohit-kumar-12345",
//   },
//   {
//     id: "2",
//     name: "Amit Kumar Sharma",
//     email: "aamitsharma30oct@gmail.com",
//     slug: "amit-kumar-sharma-23456",
//   },
//   {
//     id: "3",
//     name: "Sowjanya M",
//     email: "sowjanya.marneni@gmail.com",
//     slug: "sowjanya-m-34567",
//   },
//   {
//     id: "4",
//     name: "Adluri Aruna",
//     email: "adlooriaruna@gmail.com",
//     slug: "adluri-aruna-45678",
//   },
//   {
//     id: "5",
//     name: "Avula Sangeetha",
//     email: "a.sangeethayadav2010@gmail.com",
//     slug: "avula-sangeetha-56789",
//   },
//   {
//     id: "6",
//     name: "Burra Divya",
//     email: "burradivya1997@email.com",
//     slug: "burra-divya-67890",
//   },
//   {
//     id: "61",
//     name: "Burra Divya",
//     email: "burradivya1997@gmail.com",
//     slug: "burra-divya-67890",
//   },
//   {
//     id: "60",
//     name: "Ashish Bishnoi",
//     email: "bishnoi11011@gmail.com",
//     slug: "burra-divya-67890",
//   },
//   {
//     id: "7",
//     name: "T. Sushanthi Priya",
//     email: "sushanthineeradi@gmail.com",
//     slug: "t-sushanthi-priya-78901",
//   },
//   {
//     id: "8",
//     name: "Pallakonda Swetha",
//     email: "pallakondaswetha@gmail.com",
//     slug: "pallakonda-swetha-89012",
//   },
//   {
//     id: "9",
//     name: "Sandhyarani Mahapatro",
//     email: "sandhyaranimohapatro2000@gmail.com",
//     slug: "sandhyarani-mahapatro-90123",
//   },
//   {
//     id: "10",
//     name: "Mendu Ravalika",
//     email: "mendu.ravalika@gmail.com",
//     slug: "mendu-ravalika-11223",
//   },
//   {
//     id: "11",
//     name: "Nadeem Unnisa",
//     email: "n.nadeemunnisa1977@gmail.com",
//     slug: "nadeem-unnisa-22334",
//   },
//   {
//     id: "12",
//     name: "Amgoth Santhosh",
//     email: "amgothsanthosh831@gmail.com",
//     slug: "amgoth-santhosh-33445",
//   },
//   {
//     id: "13",
//     name: "Uppari Jyothi",
//     email: "jyothiuppari99@gmail.com",
//     slug: "uppari-jyothi-44556",
//   },
//   {
//     id: "14",
//     name: "Monika Sharma",
//     email: "monushama574@gmail.com",
//     slug: "monika-sharma-55667",
//   },
//   {
//     id: "15",
//     name: "Medari Anupa",
//     email: "anupapyar@gmail.com",
//     slug: "medari-anupa-66778",
//   },
//   {
//     id: "16",
//     name: "Shaik Rubeena Begum",
//     email: "shaikhrubeena2020@gmail.com",
//     slug: "shaik-rubeena-begum-77889",
//   },
//   {
//     id: "17",
//     name: "Vaishali Thapa",
//     email: "thapavishu29@gmail.com",
//     slug: "vaishali-thapa-88990",
//   },
//   {
//     id: "18",
//     name: "Vandan Thakur",
//     email: "vandanathakur88827@gmail.com",
//     slug: "vandan-thakur-99001",
//   },
//   {
//     id: "19",
//     name: "Himani Sharma",
//     email: "purnasharma250@gmail.com",
//     slug: "himani-sharma-10112",
//   },
//   {
//     id: "20",
//     name: "Gundala Lavanya",
//     email: "gundalalavanya@gmail.com",
//     slug: "gundala-lavanya-12123",
//   },
//   {
//     id: "21",
//     name: "Palak",
//     email: "nurseplk0228@gmail.com",
//     slug: "palak-23234",
//   },
//   {
//     id: "22",
//     name: "Medari Anupa",
//     email: "sam.sampath.d@gmail.com",
//     slug: "medari-anupa-34345",
//   },
//   {
//     id: "23",
//     name: "Nagesh",
//     email: "nageshbellamu@gmail.com",
//     slug: "nagesh-45456",
//   },
//   {
//     id: "24",
//     name: "G. Dhanalaxmi",
//     email: "veronicadeena@gmail.com",
//     slug: "g-dhanalaxmi-56567",
//   },
//   {
//     id: "25",
//     name: "Gatla Sharmila",
//     email: "gatlasharmila22@gmail.com",
//     slug: "gatla-sharmila-67678",
//   },
//   {
//     id: "26",
//     name: "A. Navaneetha",
//     email: "ludhiammu06082014@gmail.com",
//     slug: "a-navaneetha-78789",
//   },
//   {
//     id: "27",
//     name: "Marneni Divya Shalini",
//     email: "bellamkondaajith@gmail.com",
//     slug: "marneni-divya-shalini-89890",
//   },
//   {
//     id: "27",
//     name: "SANDHYARANI MAHAPATRO",
//     email: "sandhyaranimohapatro2000@gmail.com",
//     slug: "sandhyaranimohapatro2000-89890",
//   },
// ];

// const participants = [
// {
//   id: "28",
//   name: "M Bhargaveni",
//   email: "sumabutt97@gmail.com",

//   modeOfAttendance: "Online",
//   slug: "m-bhargaveni-12345",
// },
// {
//   id: "29",
//   name: "M Bhargaveni",
//   email: "sumabutta7@gmail.com",
//   mobileNumber: "9912609594",
//   designation: "GNM",
//   instituteName: "Global School of Nursing",
//   city: "Hyderabad",
//   modeOfAttendance: "Online",
//   slug: "m-bhargaveni-23456",
// },
// {
//   id: "301",
//   name: "Anupadu Anjamma",
//   email: "a.anjamma10@gmail.com",
//   slug: "anupadu-anjamma-12345",
// },
// {
//   id: "3013",
//   name: "Mac Singh",
//   email: "macsingh11011@gmail.com",
//   slug: "macsingh11011-12345",
// },
// {
//   id: "6",
//   name: "Burra Divya",
//   email: "burradivya1997@email.com",
//   slug: "burra-divya-678901",
// },
// {
//   id: "61",
//   name: "Burra Divya",
//   email: "burradivya1997@gmail.com",
//   slug: "burra-divya-678901",
// },
//   {
//     id: "61",
//     name: "JANAMPALLY SUNITHA",
//     email: "bishnoi11011@gmail.com",
//     slug: "janampally-sunitha-678901",
//   },
// ];

(async () => {
  for (const { name, slug, email, id } of participants) {
    console.log(`\n── Processing: ${name} ──────────────────────`);

    // Generate PDF and upload directly to S3
    const { url: certificateUrl } = await generateAndUploadCertificate(
      name,
      slug,
    );

    // 3. Store URL in DB + send email
    await sendCertificateEmail({
      id, // change this to the actual ID from your database
      name,
      email,
      slug: `/certificates/${slug}.pdf`,
      certificateUrl,
      senderEmail: SENDER_EMAIL,
    });

    // Add a 500ms gap before the next request
    await new Promise((resolve) => setTimeout(resolve, 500));
  }

  console.log("\n🎉  All certificates issued and emailed.");
  process.exit(0);
})();
