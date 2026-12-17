require("dotenv").config();
const dns = require("dns");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const User = require("./models/user");
const Restaurant = require("./models/Restaurants");
const Product = require("./models/Products");
const Category = require("./models/categoryModel");
const Banner = require("./models/Admin/BannerModel");
const Setting = require("./models/setting");

dns.setServers(["1.1.1.1", "8.8.8.8"]);

const makeBusinessHours = (open = "09:00 AM", close = "11:30 PM") =>
  [0, 1, 2, 3, 4, 5, 6].map((day) => ({
    day,
    open,
    close,
    isClosed: false,
    displayFormat: `${open} - ${close}`,
  }));

async function seed() {
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is missing in .env");
  }

  await mongoose.connect(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 10000,
  });

  console.log(`Connected to MongoDB database: ${mongoose.connection.name}`);

  // Ensure geospatial index exists for nearby restaurant queries
  await Restaurant.collection.createIndex({ location: "2dsphere" });
  await User.syncIndexes();

  // Clear only the craveon database collections before seeding
  await Promise.all([
    Setting.deleteMany({}),
    Banner.deleteMany({}),
    Product.deleteMany({}),
    Restaurant.deleteMany({}),
    Category.deleteMany({}),
    User.deleteMany({}),
  ]);

  // 1. Settings
  await Setting.create({ GST: 5 });

  // 2. Banners
  const banners = await Banner.insertMany([
    {
      imageUrl:
        "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=1400&q=80",
    },
    {
      imageUrl:
        "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=1400&q=80",
    },
    {
      imageUrl:
        "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=1400&q=80",
    },
  ]);

  // 3. Categories
  const categoryData = [
    {
      name: "Pizza",
      description: "Wood-fired and oven-baked artisan pizzas",
      image: {
        logo: "/c1.png",
        cover:
          "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=800&q=80",
      },
      isActive: true,
    },
    {
      name: "Burgers",
      description: "Juicy grilled burgers and crispy sandwiches",
      image: {
        logo: "/c2.png",
        cover:
          "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80",
      },
      isActive: true,
    },
    {
      name: "Biryani",
      description: "Aromatic dum biryanis and royal rice bowls",
      image: {
        logo: "/c3.png",
        cover:
          "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=800&q=80",
      },
      isActive: true,
    },
    {
      name: "Chinese",
      description: "Wok-tossed noodles, momos, and Asian bowls",
      image: {
        logo: "/c4.png",
        cover:
          "https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=800&q=80",
      },
      isActive: true,
    },
    {
      name: "North Indian",
      description: "Rich curries, tandoori breads, and thalis",
      image: {
        logo: "/c5.png",
        cover:
          "https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=800&q=80",
      },
      isActive: true,
    },
    {
      name: "South Indian",
      description: "Crispy dosas, idlis, and filter coffee",
      image: {
        logo: "/c6.png",
        cover:
          "https://images.unsplash.com/photo-1630383249896-424e482df921?auto=format&fit=crop&w=800&q=80",
      },
      isActive: true,
    },
    {
      name: "Desserts",
      description: "Cakes, brownies, pastries, and Indian sweets",
      image: {
        logo: "/c7.png",
        cover:
          "https://images.unsplash.com/photo-1551024601-bec78aea704b?auto=format&fit=crop&w=800&q=80",
      },
      isActive: true,
    },
    {
      name: "Beverages",
      description: "Fresh coffees, shakes, and coolers",
      image: {
        logo: "/c8.png",
        cover:
          "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=800&q=80",
      },
      isActive: true,
    },
  ];
  const categories = await Category.insertMany(categoryData);
  const catByName = Object.fromEntries(categories.map((c) => [c.name, c._id]));

  // 4. Users
  const hash = async (pw) => bcrypt.hash(pw, 10);

  const [adminUser, customerUser, demoUser, riderUser] = await User.insertMany([
    {
      name: "Craveon Admin",
      email: "admin@craveon.com",
      number: "9999999999",
      password: await hash("Admin@123"),
      role: "admin",
    },
    {
      name: "Rohit Sen",
      email: "user@craveon.com",
      number: "9876543210",
      password: await hash("User@123"),
      role: "user",
      addresses: [
        {
          addressLine1: "42 MG Road",
          addressLine2: "Near Palasia Square",
          city: "Indore",
          state: "Madhya Pradesh",
          zipCode: "452001",
          country: "India",
          label: "home",
        },
      ],
    },
    {
      name: "Demo Client",
      email: "demo@craveon.com",
      number: "9000000000",
      password: await hash("Demo@1234"),
      role: "user",
      addresses: [
        {
          addressLine1: "101 Vijay Nagar Square",
          addressLine2: "Near C21 Mall",
          city: "Indore",
          state: "Madhya Pradesh",
          zipCode: "452010",
          country: "India",
          label: "home",
        },
      ],
    },
    {
      name: "Vikram Rider",
      email: "rider@craveon.com",
      number: "9876500001",
      password: await hash("Rider@123"),
      role: "delivery",
    },
  ]);

  const restaurantSpecs = [
    {
      name: "La Bella Italia",
      email: "labella@craveon.com",
      number: "9810000001",
      description: "Authentic Italian wood-fired pizzas, pastas, and tiramisu.",
      address: {
        street: "Madhumilan Square, Opp. Dawa Bazar",
        city: "Indore",
        state: "Madhya Pradesh",
        zipCode: "452001",
        country: "India",
        coordinates: { lat: 22.7196, lng: 75.8577 },
      },
      coords: [75.8577, 22.7196],
      cuisine: ["Italian", "Pizza", "Pasta"],
      foodType: "Veg",
      priceRange: "$$",
      logo: "https://images.unsplash.com/photo-1514933651103-005eec06c04b?auto=format&fit=crop&w=900&q=80",
      cover:
        "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1200&q=80",
      tags: ["pizza", "italian", "veg", "family friendly"],
      rating: { average: 4.6, count: 240 },
    },
    {
      name: "Spice Garden",
      email: "spicegarden@craveon.com",
      number: "9810000002",
      description: "Royal North Indian curries, biryanis, and fresh tandoori breads.",
      address: {
        street: "56 MG Road, Near City Center",
        city: "Indore",
        state: "Madhya Pradesh",
        zipCode: "452001",
        country: "India",
        coordinates: { lat: 22.7244, lng: 75.8839 },
      },
      coords: [75.8839, 22.7244],
      cuisine: ["North Indian", "Biryani", "Mughlai"],
      foodType: "Both",
      priceRange: "$$",
      logo: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=900&q=80",
      cover:
        "https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=1200&q=80",
      tags: ["biryani", "curry", "north indian", "dinner"],
      rating: { average: 4.5, count: 310 },
    },
    {
      name: "Golden Dragon",
      email: "goldendragon@craveon.com",
      number: "9810000003",
      description: "Sizzling Indo-Chinese noodles, dim sum, and Asian rice bowls.",
      address: {
        street: "Plot 23, AB Road, Vijay Nagar",
        city: "Indore",
        state: "Madhya Pradesh",
        zipCode: "452010",
        country: "India",
        coordinates: { lat: 22.7533, lng: 75.8937 },
      },
      coords: [75.8937, 22.7533],
      cuisine: ["Chinese", "Asian", "Momos"],
      foodType: "Both",
      priceRange: "$$",
      logo: "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=900&q=80",
      cover:
        "https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=1200&q=80",
      tags: ["chinese", "noodles", "late night"],
      rating: { average: 4.4, count: 185 },
    },
    {
      name: "Café Parisienne",
      email: "cafeparisienne@craveon.com",
      number: "9810000004",
      description: "Artisan burgers, gourmet coffees, croissants, and desserts.",
      address: {
        street: "Shop 12, New Palasia",
        city: "Indore",
        state: "Madhya Pradesh",
        zipCode: "452001",
        country: "India",
        coordinates: { lat: 22.7279, lng: 75.8878 },
      },
      coords: [75.8878, 22.7279],
      cuisine: ["Cafe", "Burgers", "Desserts", "Beverages"],
      foodType: "Veg",
      priceRange: "$$",
      logo: "https://images.unsplash.com/photo-1521017432531-fbd92d768814?auto=format&fit=crop&w=900&q=80",
      cover:
        "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1200&q=80",
      tags: ["cafe", "coffee", "dessert", "burger"],
      rating: { average: 4.7, count: 275 },
    },
    {
      name: "Tandoor House",
      email: "tandoorhouse@craveon.com",
      number: "9810000005",
      description: "Charcoal-grilled kebabs, smoky tikkas, and classic dal makhani.",
      address: {
        street: "45 Sapna Sangeeta Road",
        city: "Indore",
        state: "Madhya Pradesh",
        zipCode: "452001",
        country: "India",
        coordinates: { lat: 22.7024, lng: 75.8707 },
      },
      coords: [75.8707, 22.7024],
      cuisine: ["North Indian", "Tandoor", "Kebabs"],
      foodType: "Both",
      priceRange: "$$$",
      logo: "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=900&q=80",
      cover:
        "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=1200&q=80",
      tags: ["tandoor", "kebab", "north indian"],
      rating: { average: 4.5, count: 198 },
    },
    {
      name: "Dakshin Coastal",
      email: "dakshincoastal@craveon.com",
      number: "9810000006",
      description: "Crispy South Indian dosas, coastal seafood, and filter coffee.",
      address: {
        street: "7th Floor, C21 Mall, AB Road",
        city: "Indore",
        state: "Madhya Pradesh",
        zipCode: "452010",
        country: "India",
        coordinates: { lat: 22.7441, lng: 75.8942 },
      },
      coords: [75.8942, 22.7441],
      cuisine: ["South Indian", "Coastal", "Seafood"],
      foodType: "Both",
      priceRange: "$$",
      logo: "https://images.unsplash.com/photo-1537047902294-62a40c20a6ae?auto=format&fit=crop&w=900&q=80",
      cover:
        "https://images.unsplash.com/photo-1630383249896-424e482df921?auto=format&fit=crop&w=1200&q=80",
      tags: ["south indian", "dosa", "seafood"],
      rating: { average: 4.6, count: 164 },
    },
  ];

  const ownerPass = await hash("Restro@123");
  const ownerMap = {};

  for (const spec of restaurantSpecs) {
    const owner = await User.create({
      name: spec.name,
      email: spec.email,
      number: spec.number,
      password: ownerPass,
      role: "restaurant",
    });

    await Restaurant.create({
      name: spec.name,
      description: spec.description,
      address: spec.address,
      location: {
        type: "Point",
        coordinates: spec.coords,
        displayName: `${spec.address.street}, ${spec.address.city}`,
      },
      contactInfo: {
        phones: [spec.number],
        email: spec.email,
      },
      owner: owner._id,
      businessHours: makeBusinessHours(),
      cuisine: spec.cuisine,
      priceRange: spec.priceRange,
      foodType: spec.foodType,
      deliverySettings: {
        isDeliveryAvailable: true,
        deliveryRadius: 10,
        minimumOrderAmount: 99,
        deliveryFee: 30,
        estimatedDeliveryTime: 30,
        freeDeliveryThreshold: 499,
      },
      pickupSettings: {
        isPickupAvailable: true,
        estimatedPickupTime: 15,
      },
      ratings: spec.rating,
      images: {
        logo: spec.logo,
        cover: spec.cover,
        gallery: [spec.logo, spec.cover],
      },
      tags: spec.tags,
      featured: true,
      isActive: true,
      isVerified: true,
      commissionRate: 10,
      packagingCharge: 15,
      preparationTime: 20,
      isOrderingEnabled: true,
    });

    ownerMap[spec.name] = owner._id;
  }

  // 5. Products (note: Product.restaurant stores the restaurant owner's User._id)
  const productSpecs = [
    {
      name: "Margherita Pizza",
      description: "Classic hand-tossed pizza with San Marzano sauce, mozzarella, and fresh basil.",
      restaurant: ownerMap["La Bella Italia"],
      category: catByName["Pizza"],
      price: 260,
      discountedPrice: 220,
      isVeg: true,
      image:
        "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=800&q=80",
      attributes: [
        {
          name: "Size",
          options: [
            { name: "Regular (8 inch)", price: 0 },
            { name: "Medium (10 inch)", price: 80 },
            { name: "Large (12 inch)", price: 150 },
          ],
        },
      ],
      addons: [
        { name: "Extra Mozzarella", price: 50, isVeg: true },
        { name: "Black Olives", price: 35, isVeg: true },
      ],
      tags: ["pizza", "margherita", "italian"],
      featured: true,
    },
    {
      name: "Farmhouse Veggie Pizza",
      description: "Loaded with bell peppers, sweet corn, mushrooms, olives, and jalapenos.",
      restaurant: ownerMap["La Bella Italia"],
      category: catByName["Pizza"],
      price: 340,
      discountedPrice: 299,
      isVeg: true,
      image:
        "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=800&q=80",
      attributes: [
        {
          name: "Size",
          options: [
            { name: "Regular", price: 0 },
            { name: "Medium", price: 90 },
          ],
        },
      ],
      addons: [{ name: "Cheese Burst Crust", price: 75, isVeg: true }],
      tags: ["pizza", "veggie", "farmhouse"],
      featured: true,
    },
    {
      name: "Truffle Alfredo Pasta",
      description: "Creamy penne tossed in parmesan alfredo sauce with garlic bread.",
      restaurant: ownerMap["La Bella Italia"],
      category: catByName["Pizza"],
      price: 290,
      discountedPrice: 250,
      isVeg: true,
      image:
        "https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=800&q=80",
      tags: ["pasta", "italian", "alfredo"],
      featured: false,
    },
    {
      name: "Hyderabadi Chicken Dum Biryani",
      description: "Fragrant basmati rice layered with spiced chicken, saffron, and mint raita.",
      restaurant: ownerMap["Spice Garden"],
      category: catByName["Biryani"],
      price: 320,
      discountedPrice: 279,
      isVeg: false,
      image:
        "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=800&q=80",
      addons: [
        { name: "Extra Boiled Egg", price: 25, isVeg: false },
        { name: "Extra Salan & Raita", price: 30, isVeg: true },
      ],
      tags: ["biryani", "chicken", "hyderabadi"],
      featured: true,
    },
    {
      name: "Subz Veg Dum Biryani",
      description: "Slow-cooked aromatic vegetable biryani served with burhani raita.",
      restaurant: ownerMap["Spice Garden"],
      category: catByName["Biryani"],
      price: 250,
      discountedPrice: 210,
      isVeg: true,
      image:
        "https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=800&q=80",
      tags: ["biryani", "veg"],
      featured: true,
    },
    {
      name: "Butter Chicken Masala",
      description: "Tandoori chicken simmered in velvety tomato-butter gravy.",
      restaurant: ownerMap["Spice Garden"],
      category: catByName["North Indian"],
      price: 360,
      discountedPrice: 320,
      isVeg: false,
      image:
        "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=800&q=80",
      addons: [{ name: "2 Butter Naan", price: 80, isVeg: true }],
      tags: ["butter chicken", "curry", "north indian"],
      featured: true,
    },
    {
      name: "Chilli Garlic Hakka Noodles",
      description: "Wok-tossed noodles with crisp vegetables, soy, and roasted garlic.",
      restaurant: ownerMap["Golden Dragon"],
      category: catByName["Chinese"],
      price: 210,
      discountedPrice: 179,
      isVeg: true,
      image:
        "https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=800&q=80",
      tags: ["noodles", "chinese", "hakka"],
      featured: true,
    },
    {
      name: "Crispy Honey Chilli Paneer",
      description: "Golden fried paneer cubes tossed in sweet and spicy sesame glaze.",
      restaurant: ownerMap["Golden Dragon"],
      category: catByName["Chinese"],
      price: 260,
      discountedPrice: 229,
      isVeg: true,
      image:
        "https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?auto=format&fit=crop&w=800&q=80",
      tags: ["paneer", "starter", "chinese"],
      featured: false,
    },
    {
      name: "Steamed Chicken Dim Sum (8 Pcs)",
      description: "Juicy handcrafted dumplings served with spicy Sichuan chili oil.",
      restaurant: ownerMap["Golden Dragon"],
      category: catByName["Chinese"],
      price: 240,
      discountedPrice: 199,
      isVeg: false,
      image:
        "https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?auto=format&fit=crop&w=800&q=80",
      tags: ["momos", "dimsum", "chicken"],
      featured: true,
    },
    {
      name: "Classic Smash Burger",
      description: "Crispy herb patty with cheddar cheese, lettuce, and house burger sauce.",
      restaurant: ownerMap["Café Parisienne"],
      category: catByName["Burgers"],
      price: 190,
      discountedPrice: 159,
      isVeg: true,
      image:
        "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80",
      addons: [
        { name: "Peri Peri Fries", price: 79, isVeg: true },
        { name: "Extra Cheddar Slice", price: 30, isVeg: true },
      ],
      tags: ["burger", "cheese", "cafe"],
      featured: true,
    },
    {
      name: "Belgian Chocolate Brownie",
      description: "Warm fudgy dark chocolate brownie topped with walnut crunch.",
      restaurant: ownerMap["Café Parisienne"],
      category: catByName["Desserts"],
      price: 160,
      discountedPrice: 139,
      isVeg: true,
      image:
        "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=800&q=80",
      addons: [{ name: "Vanilla Ice Cream Scoop", price: 45, isVeg: true }],
      tags: ["brownie", "chocolate", "dessert"],
      featured: true,
    },
    {
      name: "Iced Hazelnut Cold Coffee",
      description: "Double espresso shaken with chilled milk, hazelnut syrup, and cream.",
      restaurant: ownerMap["Café Parisienne"],
      category: catByName["Beverages"],
      price: 170,
      discountedPrice: 145,
      isVeg: true,
      image:
        "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=800&q=80",
      tags: ["coffee", "cold coffee", "beverage"],
      featured: true,
    },
    {
      name: "Paneer Tikka Platter",
      description: "Charcoal-roasted cottage cheese marinated in spiced yogurt with mint chutney.",
      restaurant: ownerMap["Tandoor House"],
      category: catByName["North Indian"],
      price: 290,
      discountedPrice: 249,
      isVeg: true,
      image:
        "https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?auto=format&fit=crop&w=800&q=80",
      tags: ["paneer", "tikka", "tandoor"],
      featured: true,
    },
    {
      name: "Dal Makhani & Garlic Naan Combo",
      description: "24-hour slow-simmered black lentils with cream and 2 butter garlic naans.",
      restaurant: ownerMap["Tandoor House"],
      category: catByName["North Indian"],
      price: 310,
      discountedPrice: 269,
      isVeg: true,
      image:
        "https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=800&q=80",
      tags: ["dal makhani", "naan", "combo"],
      featured: true,
    },
    {
      name: "Tandoori Chicken Half",
      description: "Juicy bone-in chicken marinated overnight and roasted in clay tandoor.",
      restaurant: ownerMap["Tandoor House"],
      category: catByName["North Indian"],
      price: 340,
      discountedPrice: 299,
      isVeg: false,
      image:
        "https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?auto=format&fit=crop&w=800&q=80",
      tags: ["tandoori chicken", "kebab"],
      featured: false,
    },
    {
      name: "Ghee Roast Masala Dosa",
      description: "Golden crispy crepe filled with spiced potato masala, sambar, and 3 chutneys.",
      restaurant: ownerMap["Dakshin Coastal"],
      category: catByName["South Indian"],
      price: 160,
      discountedPrice: 135,
      isVeg: true,
      image:
        "https://images.unsplash.com/photo-1630383249896-424e482df921?auto=format&fit=crop&w=800&q=80",
      tags: ["dosa", "south indian", "breakfast"],
      featured: true,
    },
    {
      name: "Steamed Idli & Medu Vada Platter",
      description: "3 fluffy idlis and 2 crispy medu vadas served with hot sambar and coconut chutney.",
      restaurant: ownerMap["Dakshin Coastal"],
      category: catByName["South Indian"],
      price: 140,
      discountedPrice: 119,
      isVeg: true,
      image:
        "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=800&q=80",
      tags: ["idli", "vada", "south indian"],
      featured: false,
    },
    {
      name: "Classic Filter Coffee",
      description: "Traditional South Indian frothy decoction coffee served hot.",
      restaurant: ownerMap["Dakshin Coastal"],
      category: catByName["Beverages"],
      price: 70,
      discountedPrice: 59,
      isVeg: true,
      image:
        "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=800&q=80",
      tags: ["filter coffee", "south indian"],
      featured: false,
    },
  ];

  // Use save() so Product pre-save commission hooks run cleanly
  const createdProducts = [];
  for (const spec of productSpecs) {
    const product = new Product(spec);
    await product.save();
    createdProducts.push(product);
  }

  console.log("Seed completed successfully in DB:", mongoose.connection.name);
  console.log({
    settings: await Setting.countDocuments(),
    banners: banners.length,
    categories: categories.length,
    users: await User.countDocuments(),
    restaurants: await Restaurant.countDocuments(),
    products: createdProducts.length,
  });

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
