const mongoose = require("mongoose");
require("dotenv").config();
const connectDB = require("./config/db");
const { closeDB } = require("./config/db");

const User = require("./models/User");
const Medicine = require("./models/Medicine");
const Inventory = require("./models/Inventory");

// 18 verified pharmacies across major Indian cities with accurate GeoJSON coordinates ([lng, lat])
const VENDORS = [
  // Mumbai cluster (great for testing nearby radius search & multi-vendor price comparison)
  {
    name: "Apollo Pharmacy Bandra",
    email: "apollo.bandra@vitality-vendors.com",
    phone: "9820100101",
    pharmacyName: "Apollo Pharmacy — Bandra West",
    licenseNumber: "MH-MUM-2025-101",
    street: "42, Linking Road, Bandra West",
    city: "Mumbai",
    state: "Maharashtra",
    pincode: "400050",
    lat: 19.0607,
    lng: 72.8362,
    priceFactor: 1.0,
  },
  {
    name: "Wellness Forever Andheri",
    email: "wellness.andheri@vitality-vendors.com",
    phone: "9820100102",
    pharmacyName: "Wellness Forever — Andheri West",
    licenseNumber: "MH-MUM-2025-102",
    street: "18, Lokhandwala Complex, Andheri West",
    city: "Mumbai",
    state: "Maharashtra",
    pincode: "400053",
    lat: 19.1364,
    lng: 72.8296,
    priceFactor: 0.94,
  },
  {
    name: "Noble Plus Dadar",
    email: "noble.dadar@vitality-vendors.com",
    phone: "9820100103",
    pharmacyName: "Noble Plus Pharmacy — Dadar",
    licenseNumber: "MH-MUM-2025-103",
    street: "7, Ranade Road, Dadar West",
    city: "Mumbai",
    state: "Maharashtra",
    pincode: "400028",
    lat: 19.0178,
    lng: 72.8478,
    priceFactor: 0.9,
  },
  {
    name: "Jan Aushadhi Powai",
    email: "janaushadhi.powai@vitality-vendors.com",
    phone: "9820100104",
    pharmacyName: "PM Jan Aushadhi Kendra — Powai",
    licenseNumber: "MH-MUM-2025-104",
    street: "Shop 3, Hiranandani Gardens, Powai",
    city: "Mumbai",
    state: "Maharashtra",
    pincode: "400076",
    lat: 19.1197,
    lng: 72.9051,
    priceFactor: 0.72,
  },
  // Bengaluru cluster
  {
    name: "MedPlus Indiranagar",
    email: "medplus.indiranagar@vitality-vendors.com",
    phone: "9845200201",
    pharmacyName: "MedPlus Pharmacy — Indiranagar",
    licenseNumber: "KA-BLR-2025-201",
    street: "100 Feet Road, HAL 2nd Stage",
    city: "Bengaluru",
    state: "Karnataka",
    pincode: "560038",
    lat: 12.9784,
    lng: 77.6408,
    priceFactor: 0.92,
  },
  {
    name: "Apollo Pharmacy Koramangala",
    email: "apollo.koramangala@vitality-vendors.com",
    phone: "9845200202",
    pharmacyName: "Apollo Pharmacy — Koramangala",
    licenseNumber: "KA-BLR-2025-202",
    street: "80 Feet Road, 4th Block, Koramangala",
    city: "Bengaluru",
    state: "Karnataka",
    pincode: "560034",
    lat: 12.9352,
    lng: 77.6245,
    priceFactor: 0.98,
  },
  {
    name: "TrustChemists Jayanagar",
    email: "trust.jayanagar@vitality-vendors.com",
    phone: "9845200203",
    pharmacyName: "TrustChemists — Jayanagar",
    licenseNumber: "KA-BLR-2025-203",
    street: "11th Main, 4th Block, Jayanagar",
    city: "Bengaluru",
    state: "Karnataka",
    pincode: "560011",
    lat: 12.9299,
    lng: 77.5838,
    priceFactor: 0.86,
  },
  // Delhi NCR cluster
  {
    name: "Guardian Connaught Place",
    email: "guardian.cp@vitality-vendors.com",
    phone: "9811300301",
    pharmacyName: "Guardian LifeCare — Connaught Place",
    licenseNumber: "DL-NDL-2025-301",
    street: "Block B, Inner Circle, Connaught Place",
    city: "New Delhi",
    state: "Delhi",
    pincode: "110001",
    lat: 28.6315,
    lng: 77.2167,
    priceFactor: 0.96,
  },
  {
    name: "1mg Health Hub Saket",
    email: "healthhub.saket@vitality-vendors.com",
    phone: "9811300302",
    pharmacyName: "1mg Health Hub — Saket",
    licenseNumber: "DL-NDL-2025-302",
    street: "Press Enclave Marg, Saket",
    city: "New Delhi",
    state: "Delhi",
    pincode: "110017",
    lat: 28.5245,
    lng: 77.2066,
    priceFactor: 0.88,
  },
  {
    name: "Fortis Care Noida",
    email: "fortiscare.noida@vitality-vendors.com",
    phone: "9811300303",
    pharmacyName: "CarePlus Pharmacy — Sector 18",
    licenseNumber: "UP-NOI-2025-303",
    street: "Sector 18 Market, Atta",
    city: "Noida",
    state: "Uttar Pradesh",
    pincode: "201301",
    lat: 28.5706,
    lng: 77.3261,
    priceFactor: 0.91,
  },
  // Hyderabad cluster
  {
    name: "MedPlus Banjara Hills",
    email: "medplus.banjara@vitality-vendors.com",
    phone: "9849400401",
    pharmacyName: "MedPlus Pharmacy — Banjara Hills",
    licenseNumber: "TS-HYD-2025-401",
    street: "Road No. 12, Banjara Hills",
    city: "Hyderabad",
    state: "Telangana",
    pincode: "500034",
    lat: 17.4126,
    lng: 78.4483,
    priceFactor: 0.89,
  },
  {
    name: "Apollo Hitech City",
    email: "apollo.hitech@vitality-vendors.com",
    phone: "9849400402",
    pharmacyName: "Apollo Pharmacy — Hitech City",
    licenseNumber: "TS-HYD-2025-402",
    street: "Cyber Towers Main Road, Madhapur",
    city: "Hyderabad",
    state: "Telangana",
    pincode: "500081",
    lat: 17.4483,
    lng: 78.3915,
    priceFactor: 0.97,
  },
  // Chennai
  {
    name: "Apollo T Nagar",
    email: "apollo.tnagar@vitality-vendors.com",
    phone: "9840500501",
    pharmacyName: "Apollo Pharmacy — T. Nagar",
    licenseNumber: "TN-CHN-2025-501",
    street: "Pondy Bazaar, T. Nagar",
    city: "Chennai",
    state: "Tamil Nadu",
    pincode: "600017",
    lat: 13.0418,
    lng: 80.2341,
    priceFactor: 0.93,
  },
  // Pune
  {
    name: "Wellness Forever Koregaon Park",
    email: "wellness.kp@vitality-vendors.com",
    phone: "9822600601",
    pharmacyName: "Wellness Forever — Koregaon Park",
    licenseNumber: "MH-PUN-2025-601",
    street: "Lane 7, Koregaon Park",
    city: "Pune",
    state: "Maharashtra",
    pincode: "411001",
    lat: 18.5362,
    lng: 73.8939,
    priceFactor: 0.95,
  },
  // Kolkata
  {
    name: "Frank Ross Park Street",
    email: "frankross.parkst@vitality-vendors.com",
    phone: "9830700701",
    pharmacyName: "Frank Ross Pharmacy — Park Street",
    licenseNumber: "WB-KOL-2025-701",
    street: "24, Park Street",
    city: "Kolkata",
    state: "West Bengal",
    pincode: "700016",
    lat: 22.5535,
    lng: 88.3526,
    priceFactor: 0.9,
  },
  // Ahmedabad
  {
    name: "Zydus Meds SG Highway",
    email: "zydus.sghighway@vitality-vendors.com",
    phone: "9825800801",
    pharmacyName: "Arogya Care Pharmacy — SG Highway",
    licenseNumber: "GJ-AMD-2025-801",
    street: "Prahlad Nagar Crossroads, SG Highway",
    city: "Ahmedabad",
    state: "Gujarat",
    pincode: "380015",
    lat: 23.012,
    lng: 72.5108,
    priceFactor: 0.87,
  },
  // Jaipur
  {
    name: "PinkCity Medicos",
    email: "pinkcity.malviya@vitality-vendors.com",
    phone: "9829900901",
    pharmacyName: "PinkCity Medicos — Malviya Nagar",
    licenseNumber: "RJ-JAI-2025-901",
    street: "Gaurav Tower Marg, Malviya Nagar",
    city: "Jaipur",
    state: "Rajasthan",
    pincode: "302017",
    lat: 26.8549,
    lng: 75.8056,
    priceFactor: 0.84,
  },
  // Kochi
  {
    name: "Neethi Medicals Edappally",
    email: "neethi.edappally@vitality-vendors.com",
    phone: "9847101001",
    pharmacyName: "Neethi Medical Store — Edappally",
    licenseNumber: "KL-COK-2025-1001",
    street: "NH 66 Bypass, Edappally",
    city: "Kochi",
    state: "Kerala",
    pincode: "682024",
    lat: 10.0261,
    lng: 76.3125,
    priceFactor: 0.82,
  },
];

// Deterministic pseudo-random helper so re-runs produce consistent realistic variation
const seededHash = (str) => {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
};

const seedVendors = async () => {
  const vendorPassword = process.env.VENDOR_SEED_PASSWORD;
  if (!vendorPassword || vendorPassword.length < 6) {
    console.error(
      "❌ Please set VENDOR_SEED_PASSWORD (min 6 characters) before running this script."
    );
    console.error("   Example: VENDOR_SEED_PASSWORD='your-strong-password' npm run seed:vendors");
    process.exit(1);
  }

  await connectDB();
  if (mongoose.connection.readyState !== 1) {
    console.error("❌ Cannot seed vendors because MongoDB is not connected.");
    console.error("   Make sure MONGO_URI is set correctly.");
    process.exit(1);
  }

  // Ensure geospatial & unique indexes exist for nearby pharmacy queries
  await User.createIndexes();
  await Inventory.createIndexes();

  console.log(`\n🌱 Seeding ${VENDORS.length} verified vendors with locations and stock...\n`);

  const createdVendors = [];
  let newlyCreatedCount = 0;
  let existingCount = 0;

  for (const v of VENDORS) {
    let vendorDoc = await User.findOne({ email: v.email });
    if (!vendorDoc) {
      vendorDoc = await User.create({
        name: v.name,
        email: v.email,
        password: vendorPassword,
        role: "vendor",
        phone: v.phone,
        isActive: true,
        isEmailVerified: true,
        vendorDetails: {
          pharmacyName: v.pharmacyName,
          licenseNumber: v.licenseNumber,
          address: {
            street: v.street,
            city: v.city,
            state: v.state,
            pincode: v.pincode,
            coordinates: { lat: v.lat, lng: v.lng },
          },
          location: {
            type: "Point",
            coordinates: [v.lng, v.lat], // GeoJSON strictly uses [lng, lat]
          },
          isVerified: true,
          approvedAt: new Date(),
        },
      });
      newlyCreatedCount += 1;
      console.log(`✅ Created vendor: ${v.pharmacyName} (${v.city})`);
    } else {
      existingCount += 1;
      // Keep verification and coordinates populated if previously incomplete
      let updated = false;
      if (!vendorDoc.vendorDetails?.isVerified) {
        vendorDoc.vendorDetails.isVerified = true;
        updated = true;
      }
      if (
        !vendorDoc.vendorDetails?.location?.coordinates ||
        (vendorDoc.vendorDetails.location.coordinates[0] === 0 &&
          vendorDoc.vendorDetails.location.coordinates[1] === 0)
      ) {
        vendorDoc.vendorDetails.location = {
          type: "Point",
          coordinates: [v.lng, v.lat],
        };
        updated = true;
      }
      if (updated) await vendorDoc.save({ validateBeforeSave: false });
      console.log(`ℹ️  Vendor exists: ${v.pharmacyName} (${v.city})`);
    }
    createdVendors.push({ doc: vendorDoc, meta: v });
  }

  // Load medicines from DB to populate stock across vendors
  const medicines = await Medicine.find({ isActive: true }).select("name averagePrice");
  if (medicines.length === 0) {
    console.warn("\n⚠️  No medicines found in database. Run 'node server/seed.js' first to create medicines, then re-run this script to stock vendors.");
    await closeDB();
    process.exit(0);
  }

  console.log(`\n📦 Populating inventory across ${createdVendors.length} vendors for ${medicines.length} medicines...\n`);

  let inventoryCreated = 0;
  let inventorySkipped = 0;
  const now = new Date();

  for (const { doc: vendorDoc, meta } of createdVendors) {
    const bulkOps = [];

    for (const med of medicines) {
      const h = seededHash(`${meta.email}:${med.name}`);

      // Each vendor carries ~85% of the catalog for realistic availability differences
      if (h % 100 >= 85) continue;

      const basePrice = med.averagePrice && med.averagePrice > 0 ? med.averagePrice : 40;
      const variance = 0.92 + (h % 18) / 100; // 0.92 - 1.09
      const mrp = Math.max(5, Math.round(basePrice * 1.15));
      const price = Math.max(3, Math.min(mrp, Math.round(basePrice * meta.priceFactor * variance)));
      const discount = mrp > 0 ? Math.max(0, Math.round(((mrp - price) / mrp) * 100)) : 0;

      // Include ~12% low-stock items (3-14 units) so vendor alerts look realistic, ~4% out of stock
      let stock;
      const bucket = h % 25;
      if (bucket === 0) {
        stock = 0;
      } else if (bucket <= 3) {
        stock = 3 + (h % 12); // Low stock alert range
      } else {
        stock = 40 + (h % 360); // Healthy stock 40-399
      }

      const monthsAhead = 6 + (h % 19); // 6 to 24 months out
      const expiryDate = new Date(now.getFullYear(), now.getMonth() + monthsAhead, 28);
      const batchNumber = `${meta.city.slice(0, 3).toUpperCase()}-${(h % 90000) + 10000}`;

      bulkOps.push({
        updateOne: {
          filter: { vendor: vendorDoc._id, medicine: med._id },
          update: {
            $setOnInsert: {
              vendor: vendorDoc._id,
              medicine: med._id,
              price,
              mrp,
              discount,
              stock,
              inStock: stock > 0,
              expiryDate,
              batchNumber,
              lastUpdated: new Date(),
            },
          },
          upsert: true,
        },
      });
    }

    if (bulkOps.length > 0) {
      const result = await Inventory.bulkWrite(bulkOps, { ordered: false });
      inventoryCreated += result.upsertedCount || 0;
      inventorySkipped += bulkOps.length - (result.upsertedCount || 0);
    }
  }

  const cities = [...new Set(VENDORS.map((v) => v.city))];
  console.log("═══════════════════════════════════════════════════════");
  console.log("✅ Multi-vendor seeding complete!");
  console.log(`   Vendors created:    ${newlyCreatedCount} (existing: ${existingCount})`);
  console.log(`   Cities covered:     ${cities.length} (${cities.join(", ")})`);
  console.log(`   Inventory created:  ${inventoryCreated} (skipped existing: ${inventorySkipped})`);
  console.log("   Geospatial index:   2dsphere ready on vendorDetails.location");
  console.log("═══════════════════════════════════════════════════════\n");

  await closeDB();
  process.exit(0);
};

seedVendors().catch(async (err) => {
  console.error("❌ Vendor seed failed:", err.message);
  await closeDB();
  process.exit(1);
});
