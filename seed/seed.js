import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import { runScript, Summary } from './db.js';

// ─── Helpers ──────────────────────────────────────────────────────────────────
// Deterministic _id per (collection, index) so re-running the seed upserts the
// same 200 logical records instead of creating fresh random ones each time.
// Each collection gets its own namespace byte so ids never collide across collections.
const COLLECTION_NAMESPACE = {
  users: 0x01, categories: 0x02, products: 0x03, addresses: 0x04, coupons: 0x05,
  orders: 0x06, payments: 0x07, carts: 0x08, wishlists: 0x09, reviews: 0x0a, notifications: 0x0b,
};
const detIds = (namespace, count) => {
  const ns = COLLECTION_NAMESPACE[namespace];
  return Array.from({ length: count }, (_, i) =>
    new mongoose.Types.ObjectId(`${ns.toString(16).padStart(2, '0')}${(i + 1).toString(16).padStart(22, '0')}`)
  );
};
const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const pickN = (arr, n) => [...arr].sort(() => 0.5 - Math.random()).slice(0, n);
const randDate = (daysAgo = 730) => new Date(Date.now() - rand(1, daysAgo) * 86400000);
const futureDate = days => new Date(Date.now() + days * 86400000);
const pastDate = days => new Date(Date.now() - days * 86400000);
const slugify = str => str.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

const genId = (prefix) => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let s = prefix + '-';
  for (let i = 0; i < 6; i++) s += chars[rand(0, chars.length - 1)];
  return s;
};

// Zero-padded numeric IDs for Cart / Wishlist (e.g. CART000001)
const genNumericId = (prefix, digits = 6) => {
  const num = Math.floor(Math.random() * (Math.pow(10, digits) - 1)) + 1;
  return `${prefix}${String(num).padStart(digits, '0')}`;
};

function pickWeighted(arr, weights) {
  const total = weights.reduce((s, w) => s + w, 0);
  let r = Math.random() * total;
  for (let i = 0; i < arr.length; i++) { r -= weights[i]; if (r <= 0) return arr[i]; }
  return arr[arr.length - 1];
}

// ─── Data Pools ───────────────────────────────────────────────────────────────
const FIRST_NAMES = [
  'Aarav','Aditya','Akash','Amit','Ananya','Anjali','Arjun','Aryan','Deepak','Divya',
  'Gaurav','Harshit','Ishaan','Kavya','Kiran','Krishna','Lakshmi','Manish','Meera','Mohan',
  'Nandini','Neha','Nikhil','Nikita','Pankaj','Pooja','Pradeep','Priya','Rahul','Raj',
  'Rajan','Rajesh','Rakesh','Ramesh','Riya','Rohit','Sachin','Sandeep','Sangita','Sanjay',
  'Shreya','Siddharth','Sneha','Suresh','Tanvi','Tarun','Usha','Vijay','Vikram','Vinay',
  'Vishal','Vivek','Yash','Zara','Bhavna','Chirag','Dhruv','Esha','Farhan','Geeta',
  'Hemant','Indira','Jayesh','Komal','Lalit','Madhuri','Naveen','Omkar','Payal','Qadir',
];

const LAST_NAMES = [
  'Agarwal','Bose','Chakraborty','Choudhary','Das','Desai','Dubey','Gupta','Iyer','Jain',
  'Jha','Kapoor','Khan','Kumar','Mehta','Mishra','Mukherjee','Nair','Naidu','Patel',
  'Pillai','Rao','Reddy','Saxena','Shah','Sharma','Singh','Sinha','Trivedi','Varma',
  'Verma','Yadav','Bansal','Bhatt','Chauhan','Chopra','Dutta','Gandhi','Khanna','Malhotra',
];

const CITIES = [
  { city: 'Mumbai', state: 'Maharashtra', pin: ['400001','400002','400003','400056','400069'] },
  { city: 'Delhi', state: 'Delhi', pin: ['110001','110002','110003','110016','110085'] },
  { city: 'Bangalore', state: 'Karnataka', pin: ['560001','560002','560034','560078','560100'] },
  { city: 'Chennai', state: 'Tamil Nadu', pin: ['600001','600002','600017','600042','600073'] },
  { city: 'Hyderabad', state: 'Telangana', pin: ['500001','500002','500016','500072','500089'] },
  { city: 'Kolkata', state: 'West Bengal', pin: ['700001','700002','700019','700054','700091'] },
  { city: 'Pune', state: 'Maharashtra', pin: ['411001','411002','411014','411057','411045'] },
  { city: 'Ahmedabad', state: 'Gujarat', pin: ['380001','380002','380015','380054','380061'] },
  { city: 'Jaipur', state: 'Rajasthan', pin: ['302001','302002','302012','302021','302039'] },
  { city: 'Lucknow', state: 'Uttar Pradesh', pin: ['226001','226002','226010','226022','226028'] },
  { city: 'Chandigarh', state: 'Punjab', pin: ['160001','160002','160014','160017','160022'] },
  { city: 'Bhopal', state: 'Madhya Pradesh', pin: ['462001','462002','462010','462016','462041'] },
  { city: 'Kochi', state: 'Kerala', pin: ['682001','682002','682011','682017','682025'] },
  { city: 'Surat', state: 'Gujarat', pin: ['395001','395002','395004','395009','395010'] },
  { city: 'Nagpur', state: 'Maharashtra', pin: ['440001','440002','440010','440013','440025'] },
  { city: 'Indore', state: 'Madhya Pradesh', pin: ['452001','452002','452006','452010','452018'] },
  { city: 'Patna', state: 'Bihar', pin: ['800001','800002','800007','800013','800020'] },
  { city: 'Visakhapatnam', state: 'Andhra Pradesh', pin: ['530001','530002','530007','530016','530026'] },
  { city: 'Coimbatore', state: 'Tamil Nadu', pin: ['641001','641002','641004','641012','641046'] },
  { city: 'Srinagar', state: 'Jammu & Kashmir', pin: ['190001','190002','190005','190008','190010'] },
];

const ADDRESS_LINES = [
  'Flat 4A, Sunrise Apartments','12, MG Road','Plot 7, Sector 18','House No. 33, Gandhi Nagar',
  '101, Palm Grove Society','22B, Nehru Street','Villa 9, Green Park','Flat 201, Shanti Towers',
  '45, Rajiv Gandhi Colony','A-404, Vasant Kunj','B-Wing, Anand Vihar','Plot 45, DLF Phase 2',
  'C-23, Indira Nagar','78, Civil Lines','Tower 3, Indiabulls City','Row House 14, Shankar Peth',
  'H.No 56, Saket Colony','Flat 302, Krishna Towers','Shop 7, Laxmi Complex','No. 88, Park Avenue',
];

const ADDRESS_LINE2 = [
  'Near Metro Station','Opp. City Mall','Behind HDFC Bank','Near Bus Stand',
  'Next to Post Office','Above SBI Branch','Near Railway Station','','','',
];

// ─── Category definitions ─────────────────────────────────────────────────────
const ROOT_CAT_DEFS = [
  { name: 'Electronics', desc: 'Gadgets, devices and consumer electronics' },
  { name: 'Mobile Phones', desc: 'Smartphones and mobile accessories' },
  { name: 'Laptops & Computers', desc: 'Laptops, desktops and peripherals' },
  { name: "Men's Clothing", desc: 'Shirts, trousers, ethnic wear for men' },
  { name: "Women's Clothing", desc: 'Sarees, kurtas, western wear for women' },
  { name: "Kids' Clothing", desc: 'Clothing for boys and girls' },
  { name: 'Footwear', desc: 'Shoes, sandals, boots and slippers' },
  { name: 'Home & Kitchen', desc: 'Appliances, cookware and home decor' },
  { name: 'Books', desc: 'Fiction, non-fiction, education and more' },
  { name: 'Sports & Fitness', desc: 'Equipment, activewear and nutrition' },
  { name: 'Beauty & Personal Care', desc: 'Skincare, haircare and grooming' },
  { name: 'Toys & Games', desc: 'Toys for all ages' },
  { name: 'Grocery & Food', desc: 'Packaged food, snacks and beverages' },
  { name: 'Automotive', desc: 'Car and bike accessories' },
  { name: 'Watches & Accessories', desc: 'Watches, belts, wallets and bags' },
];

const SUB_CAT_NAMES = [
  'Smartphones','Feature Phones','Phone Cases','Screen Guards','Power Banks',
  'Gaming Laptops','Business Laptops','Ultrabooks','Desktop PCs','Monitors','Keyboards & Mice',
  'Formal Shirts','Casual Shirts','T-Shirts','Jeans','Trousers','Ethnic Kurtas','Jackets & Coats',
  'Sarees','Anarkali Suits','Salwar Suits','Western Tops','Dresses','Leggings','Ethnic Sets',
  "Boys' Clothing","Girls' Clothing","Infants' Clothing",'School Uniforms',
  "Men's Casual Shoes","Men's Formal Shoes","Women's Heels","Women's Flats",
  'Sports Shoes','Sandals','Boots','Slippers & Flip Flops','Kolhapuri Chappals',
  'Mixer Grinders','Pressure Cookers','Non-stick Cookware','Induction Cooktops','Air Fryers',
  'Bedsheets & Pillow Covers','Curtains & Blinds','Storage & Organisation','Wall Art & Decor',
  'Fiction Novels','Non-Fiction','Self Help & Motivation','Technical & Engineering Books',
  "Children's Books",'Comics & Graphic Novels','Biographies','History & Politics',
  'Cricket Equipment','Football','Badminton','Yoga & Meditation','Gym Equipment','Cycling',
  'Protein Supplements','Pre-Workout','Sports Clothing',
  'Face Wash & Cleansers','Moisturisers & Serums','Sunscreen','Shampoos','Conditioners',
  'Lipstick & Lip Gloss','Foundation & Concealer','Kajal & Eyeliner',"Men's Grooming",
  'Action Figures','Board Games','Educational Toys','Remote Control Toys','Soft Toys','Puzzles',
  'Baby & Infant Toys','Arts & Crafts Kits',
  'Tea & Coffee','Snacks & Chips','Organic Foods','Cooking Oils','Spices & Masalas',
  'Instant Foods','Dry Fruits & Nuts','Beverages',
  'Car Accessories','Bike Accessories','Helmets','Car Care Products','Dash Cameras',
  'Wrist Watches','Smart Watches','Sunglasses','Belts','Wallets','Handbags & Totes',
  'Headphones & Earphones','Bluetooth Speakers','Smart TVs','Tablets','Cameras & Lenses',
  'Air Conditioners','Refrigerators','Washing Machines',
  'Running Shoes','Basketball Shoes','Tennis Shoes',
  'Anti-Ageing Skincare','Hair Colour & Treatments',
  'Building Blocks','Water Guns & Outdoor Toys',
  'Green Tea & Herbal Drinks','Packaged Snacks',
  'Seat Covers & Car Mats','Tyre & Wheel Accessories',
  'Couples Watches','Luxury Watches',
  'Formal Trousers & Chinos','Sweatshirts & Hoodies',
  'Ethnic Footwear','Sports Sandals',
  'Hair Dryers & Straighteners','Electric Shavers',
  'Puzzles & Brain Teasers','Outdoor Sports Toys',
  'Breakfast Cereals & Oats','Jams & Spreads',
  'Motorcycle Accessories','Bicycle Parts',
  'Travel Bags & Luggage','School Bags',
];

// ─── Product definitions ──────────────────────────────────────────────────────
const PRODUCT_DEFS = [
  // Electronics / Mobile
  { name:'Samsung Galaxy S24 Ultra',brand:'Samsung',price:129999,compare:149999,stock:45,catIdx:0,type:'electronics' },
  { name:'Apple iPhone 15 Pro Max',brand:'Apple',price:159999,compare:179999,stock:30,catIdx:0,type:'electronics' },
  { name:'OnePlus 12 5G',brand:'OnePlus',price:64999,compare:74999,stock:80,catIdx:1,type:'electronics' },
  { name:'Realme GT 6',brand:'Realme',price:34999,compare:39999,stock:120,catIdx:1,type:'electronics' },
  { name:'Xiaomi 14 Ultra',brand:'Xiaomi',price:99999,compare:114999,stock:25,catIdx:1,type:'electronics' },
  { name:'Samsung Galaxy A55 5G',brand:'Samsung',price:39999,compare:44999,stock:150,catIdx:1,type:'electronics' },
  { name:'Motorola Edge 50 Pro',brand:'Motorola',price:31999,compare:36999,stock:90,catIdx:1,type:'electronics' },
  { name:'Vivo V30 Pro',brand:'Vivo',price:49999,compare:54999,stock:70,catIdx:1,type:'electronics' },
  { name:'OPPO Find X7',brand:'OPPO',price:69999,compare:79999,stock:40,catIdx:1,type:'electronics' },
  { name:'Nothing Phone 2a',brand:'Nothing',price:23999,compare:27999,stock:200,catIdx:1,type:'electronics' },
  { name:'Boat Rockerz 450 Bluetooth Headphone',brand:'Boat',price:1299,compare:2999,stock:500,catIdx:0,type:'electronics' },
  { name:'Noise ColorFit Pro 5 Smart Watch',brand:'Noise',price:2499,compare:4999,stock:300,catIdx:0,type:'electronics' },
  { name:'JBL Charge 5 Portable Speaker',brand:'JBL',price:15999,compare:19999,stock:80,catIdx:0,type:'electronics' },
  { name:'Sony WH-1000XM5 Noise Cancelling Headphones',brand:'Sony',price:29990,compare:34990,stock:60,catIdx:0,type:'electronics' },
  { name:'Samsung 65 Inch QLED 4K Smart TV',brand:'Samsung',price:89999,compare:109999,stock:20,catIdx:0,type:'electronics' },
  { name:'LG 43 Inch Full HD Smart TV',brand:'LG',price:39999,compare:49999,stock:35,catIdx:0,type:'electronics' },
  { name:'Dell Inspiron 15 Intel Core i5',brand:'Dell',price:54999,compare:64999,stock:40,catIdx:2,type:'electronics' },
  { name:'HP Pavilion Gaming Laptop RTX 4060',brand:'HP',price:89999,compare:104999,stock:25,catIdx:2,type:'electronics' },
  { name:'Lenovo IdeaPad Slim 5 Intel Core i7',brand:'Lenovo',price:69999,compare:79999,stock:35,catIdx:2,type:'electronics' },
  { name:'ASUS ROG Strix G15 Gaming Laptop',brand:'Asus',price:129999,compare:149999,stock:15,catIdx:2,type:'electronics' },
  { name:'Apple MacBook Air M3',brand:'Apple',price:114900,compare:124900,stock:20,catIdx:2,type:'electronics' },
  { name:'Canon EOS 200D Mark II DSLR Camera',brand:'Canon',price:59999,compare:69999,stock:30,catIdx:0,type:'electronics' },
  { name:'Apple iPad Air 5th Generation',brand:'Apple',price:59900,compare:69900,stock:45,catIdx:0,type:'electronics' },
  { name:'Samsung Galaxy Tab S9 FE',brand:'Samsung',price:44999,compare:54999,stock:55,catIdx:0,type:'electronics' },
  { name:'boAt Airdopes 141 TWS Earbuds',brand:'Boat',price:799,compare:1999,stock:1000,catIdx:0,type:'electronics' },
  { name:'Philips H4325 Hair Dryer 1200W',brand:'Philips',price:899,compare:1499,stock:200,catIdx:0,type:'electronics' },
  { name:'Mi Smart Band 8 Fitness Tracker',brand:'Xiaomi',price:2999,compare:3999,stock:400,catIdx:0,type:'electronics' },
  // Men's Clothing
  { name:"Raymond Men's Regular Fit Formal Shirt",brand:'Raymond',price:1499,compare:2499,stock:200,catIdx:3,type:'clothing' },
  { name:"Louis Philippe Men's Slim Fit Shirt",brand:'Louis Philippe',price:1899,compare:2999,stock:150,catIdx:3,type:'clothing' },
  { name:"Allen Solly Men's Stretch Chinos",brand:'Allen Solly',price:1699,compare:2499,stock:180,catIdx:3,type:'clothing' },
  { name:"Van Heusen Men's Blazer",brand:'Van Heusen',price:3999,compare:5999,stock:80,catIdx:3,type:'clothing' },
  { name:"Fabindia Men's Cotton Kurta",brand:'Fabindia',price:1299,compare:1799,stock:160,catIdx:3,type:'clothing' },
  { name:"Levi's 511 Slim Fit Jeans",brand:"Levi's",price:3499,compare:4999,stock:120,catIdx:3,type:'clothing' },
  { name:"H&M Men's Regular Fit T-Shirt",brand:'H&M',price:799,compare:999,stock:300,catIdx:3,type:'clothing' },
  { name:"Peter England Men's Party Shirt",brand:'Peter England',price:1299,compare:1799,stock:140,catIdx:3,type:'clothing' },
  { name:"Manyavar Men's Sherwani",brand:'Manyavar',price:8999,compare:12999,stock:40,catIdx:3,type:'clothing' },
  { name:"UCB Men's Graphic Tee",brand:'United Colors of Benetton',price:999,compare:1599,stock:220,catIdx:3,type:'clothing' },
  { name:"Puma Men's Track Jacket",brand:'Puma',price:2499,compare:3499,stock:100,catIdx:3,type:'clothing' },
  { name:"Arrow Men's Regular Fit Trousers",brand:'Arrow',price:1999,compare:2799,stock:130,catIdx:3,type:'clothing' },
  // Women's Clothing
  { name:"Biba Women's Cotton Kurta",brand:'Biba',price:999,compare:1499,stock:200,catIdx:4,type:'clothing' },
  { name:"W Women's Printed Dress",brand:'W',price:1499,compare:2199,stock:160,catIdx:4,type:'clothing' },
  { name:"Libas Women's Silk Saree",brand:'Libas',price:1999,compare:2999,stock:100,catIdx:4,type:'clothing' },
  { name:"Jaipur Kurti Women's Anarkali Kurta",brand:'Jaipur Kurti',price:1399,compare:1999,stock:180,catIdx:4,type:'clothing' },
  { name:"Global Desi Women's Ethnic Dress",brand:'Global Desi',price:1799,compare:2499,stock:120,catIdx:4,type:'clothing' },
  { name:"Fabindia Women's Printed Kurta Set",brand:'Fabindia',price:2499,compare:3499,stock:90,catIdx:4,type:'clothing' },
  { name:"Zara Women's Satin Blazer",brand:'Zara',price:4999,compare:6999,stock:50,catIdx:4,type:'clothing' },
  { name:"H&M Women's Ribbed Top",brand:'H&M',price:699,compare:999,stock:250,catIdx:4,type:'clothing' },
  // Kids
  { name:"HRX by Hrithik Roshan Boys' Tee",brand:'HRX',price:499,compare:699,stock:300,catIdx:5,type:'clothing' },
  { name:"Mothercare Girls' Floral Dress",brand:'Mothercare',price:799,compare:1199,stock:200,catIdx:5,type:'clothing' },
  { name:"Hopscotch Boys' Denim Jeans",brand:'Hopscotch',price:699,compare:999,stock:250,catIdx:5,type:'clothing' },
  // Footwear
  { name:'Nike Air Max 270 Running Shoes',brand:'Nike',price:11999,compare:14999,stock:80,catIdx:6,type:'footwear' },
  { name:'Adidas Ultraboost 22 Running Shoes',brand:'Adidas',price:14999,compare:18999,stock:60,catIdx:6,type:'footwear' },
  { name:'Puma RS-X Casual Sneakers',brand:'Puma',price:6999,compare:8999,stock:100,catIdx:6,type:'footwear' },
  { name:'Reebok Classic Leather Sneakers',brand:'Reebok',price:5999,compare:7999,stock:90,catIdx:6,type:'footwear' },
  { name:"Bata Men's Derby Formal Shoes",brand:'Bata',price:2499,compare:3499,stock:150,catIdx:6,type:'footwear' },
  { name:"Liberty Force 10 Men's Sports Shoes",brand:'Liberty',price:1799,compare:2499,stock:200,catIdx:6,type:'footwear' },
  { name:"Woodland Men's Leather Boots",brand:'Woodland',price:4999,compare:6999,stock:70,catIdx:6,type:'footwear' },
  { name:"Red Tape Men's Casual Sneakers",brand:'Red Tape',price:2999,compare:3999,stock:120,catIdx:6,type:'footwear' },
  { name:"Metro Women's Block Heel Sandals",brand:'Metro',price:1999,compare:2999,stock:110,catIdx:6,type:'footwear' },
  { name:"Catwalk Women's Ballet Flat Shoes",brand:'Catwalk',price:1499,compare:1999,stock:130,catIdx:6,type:'footwear' },
  { name:'Paragon Hawai Casual Slippers',brand:'Paragon',price:199,compare:299,stock:500,catIdx:6,type:'footwear' },
  { name:'Nike Mercurial Football Boots',brand:'Nike',price:8999,compare:12999,stock:45,catIdx:6,type:'footwear' },
  // Home & Kitchen
  { name:'Prestige Iris Plus 750W Mixer Grinder',brand:'Prestige',price:3499,compare:4999,stock:100,catIdx:7,type:'home' },
  { name:'Hawkins Contura Pressure Cooker 5 Litre',brand:'Hawkins',price:2799,compare:3499,stock:120,catIdx:7,type:'home' },
  { name:'Pigeon Non-Stick Tawa 28cm',brand:'Pigeon',price:799,compare:1299,stock:200,catIdx:7,type:'home' },
  { name:'Butterfly Smart Induction Cooktop 2000W',brand:'Butterfly',price:1999,compare:2999,stock:80,catIdx:7,type:'home' },
  { name:'Bajaj 36L Personal Air Cooler',brand:'Bajaj',price:9999,compare:12999,stock:40,catIdx:7,type:'home' },
  { name:'Bombay Dyeing King Size Bedsheet Set',brand:'Bombay Dyeing',price:1299,compare:1999,stock:150,catIdx:7,type:'home' },
  { name:'Solimo Memory Foam Mattress 6 Inch Queen',brand:'Solimo',price:7999,compare:10999,stock:30,catIdx:7,type:'home' },
  { name:'Milton Thermosteel Flip Lid Flask 750ml',brand:'Milton',price:899,compare:1299,stock:250,catIdx:7,type:'home' },
  { name:'Wonderchef Royal Velvet Fry Pan 24cm',brand:'Wonderchef',price:2499,compare:3499,stock:90,catIdx:7,type:'home' },
  { name:'Cello Opalware Dinner Set 27 Pieces',brand:'Cello',price:1999,compare:2999,stock:60,catIdx:7,type:'home' },
  { name:'Philips HL7707 600W Mixer Grinder',brand:'Philips',price:4499,compare:5999,stock:70,catIdx:7,type:'home' },
  { name:'Signoraware Compact Smart Lunch Box',brand:'Signoraware',price:499,compare:699,stock:300,catIdx:7,type:'home' },
  // Books
  { name:'The Alchemist by Paulo Coelho',brand:'HarperCollins',price:299,compare:399,stock:500,catIdx:8,type:'books' },
  { name:'Atomic Habits by James Clear',brand:'Penguin Random House',price:449,compare:599,stock:400,catIdx:8,type:'books' },
  { name:'Wings of Fire by APJ Abdul Kalam',brand:'Universities Press',price:199,compare:299,stock:600,catIdx:8,type:'books' },
  { name:'The Immortals of Meluha by Amish Tripathi',brand:'Westland',price:349,compare:499,stock:450,catIdx:8,type:'books' },
  { name:'Rich Dad Poor Dad by Robert Kiyosaki',brand:'Plata Publishing',price:299,compare:399,stock:500,catIdx:8,type:'books' },
  { name:'Sapiens by Yuval Noah Harari',brand:'Vintage Books',price:549,compare:699,stock:350,catIdx:8,type:'books' },
  { name:'The Psychology of Money by Morgan Housel',brand:'Harriman House',price:449,compare:549,stock:400,catIdx:8,type:'books' },
  { name:'Ikigai by Hector Garcia',brand:'Penguin Books',price:299,compare:399,stock:450,catIdx:8,type:'books' },
  { name:'Zero to One by Peter Thiel',brand:'Crown Business',price:499,compare:599,stock:300,catIdx:8,type:'books' },
  { name:'The 5 AM Club by Robin Sharma',brand:'HarperCollins',price:399,compare:499,stock:380,catIdx:8,type:'books' },
  // Sports
  { name:'Cosco Pivot Football Size 5',brand:'Cosco',price:799,compare:999,stock:200,catIdx:9,type:'sports' },
  { name:'SG Sunny Gold Cricket Bat English Willow',brand:'SG',price:2999,compare:3999,stock:80,catIdx:9,type:'sports' },
  { name:'GM Purist II DXM Cricket Bat',brand:'GM',price:3999,compare:5499,stock:60,catIdx:9,type:'sports' },
  { name:'Yonex Voltric Badminton Racket',brand:'Yonex',price:1999,compare:2999,stock:100,catIdx:9,type:'sports' },
  { name:'Decathlon Domyos Thick Yoga Mat 8mm',brand:'Decathlon',price:899,compare:1299,stock:150,catIdx:9,type:'sports' },
  { name:'Boldfit Heavy Resistance Bands Set of 5',brand:'Boldfit',price:699,compare:999,stock:200,catIdx:9,type:'sports' },
  { name:'Protoner Iron Dumbbell Set 20kg Pair',brand:'Protoner',price:2999,compare:3999,stock:70,catIdx:9,type:'sports' },
  { name:'MuscleBlaze Whey Protein 2kg Chocolate',brand:'MuscleBlaze',price:3499,compare:4499,stock:90,catIdx:9,type:'sports' },
  { name:'Nivia Deflect Basketball Size 7',brand:'Nivia',price:1299,compare:1599,stock:120,catIdx:9,type:'sports' },
  { name:'Adidas Speed Skipping Rope',brand:'Adidas',price:599,compare:799,stock:300,catIdx:9,type:'sports' },
  // Beauty
  { name:'Lakme 9 to 5 Weightless Mousse Foundation',brand:'Lakme',price:499,compare:649,stock:250,catIdx:10,type:'beauty' },
  { name:'Mamaearth Vitamin C Daily Glow Face Wash 100ml',brand:'Mamaearth',price:299,compare:399,stock:400,catIdx:10,type:'beauty' },
  { name:'WOW Apple Cider Vinegar Shampoo 300ml',brand:'WOW',price:349,compare:499,stock:350,catIdx:10,type:'beauty' },
  { name:'Biotique Bio Papaya Revitalising Tan-Removal Scrub',brand:'Biotique',price:199,compare:299,stock:300,catIdx:10,type:'beauty' },
  { name:'Himalaya Moisturizing Aloe Vera Face Cream 50ml',brand:'Himalaya',price:149,compare:199,stock:500,catIdx:10,type:'beauty' },
  { name:'Dove Intense Repair Conditioner 340ml',brand:'Dove',price:249,compare:329,stock:350,catIdx:10,type:'beauty' },
  { name:'Garnier Men Oil Control Face Wash 100ml',brand:'Garnier',price:199,compare:249,stock:400,catIdx:10,type:'beauty' },
  { name:'Colorbar Sinful Matte Lipstick',brand:'Colorbar',price:549,compare:699,stock:200,catIdx:10,type:'beauty' },
  { name:'Forest Essentials Luminous Kashmiri Mud Face Pack',brand:'Forest Essentials',price:1999,compare:2499,stock:80,catIdx:10,type:'beauty' },
  { name:'Nivea Body Lotion Soft 250ml',brand:'Nivea',price:199,compare:249,stock:450,catIdx:10,type:'beauty' },
  { name:'Plum Grape Seed & Sea Buckthorn Face Serum',brand:'Plum',price:649,compare:849,stock:150,catIdx:10,type:'beauty' },
  // Toys
  { name:'LEGO Classic Brick Box 484 Pieces',brand:'LEGO',price:2999,compare:3999,stock:100,catIdx:11,type:'toys' },
  { name:'Hot Wheels Track Builder Unlimited Spiral Set',brand:'Hot Wheels',price:1499,compare:1999,stock:120,catIdx:11,type:'toys' },
  { name:'Barbie Dream House Playset',brand:'Barbie',price:4999,compare:6999,stock:60,catIdx:11,type:'toys' },
  { name:'Funskool Monopoly India Board Game',brand:'Funskool',price:799,compare:999,stock:200,catIdx:11,type:'toys' },
  { name:'Webby Remote Control Police Car',brand:'Webby',price:1299,compare:1799,stock:130,catIdx:11,type:'toys' },
  { name:"Hamleys Floppy Bunny Soft Toy 30cm",brand:'Hamleys',price:799,compare:1199,stock:150,catIdx:11,type:'toys' },
  { name:'Skillofun Wooden Alphabet Puzzle',brand:'Skillofun',price:499,compare:699,stock:180,catIdx:11,type:'toys' },
  { name:"Rubik's Cube 3x3 Original",brand:"Rubik's",price:349,compare:499,stock:300,catIdx:11,type:'toys' },
  // Grocery
  { name:'Tata Tea Premium 250g',brand:'Tata Tea',price:149,compare:179,stock:800,catIdx:12,type:'grocery' },
  { name:'Nescafe Classic Instant Coffee 200g',brand:'Nescafe',price:499,compare:599,stock:600,catIdx:12,type:'grocery' },
  { name:"Lay's Classic Salted Chips 100g",brand:"Lay's",price:30,compare:35,stock:2000,catIdx:12,type:'grocery' },
  { name:'Patanjali Desi Cow Pure Ghee 1kg',brand:'Patanjali',price:599,compare:699,stock:500,catIdx:12,type:'grocery' },
  { name:'Organic India Tulsi Green Tea 25 Bags',brand:'Organic India',price:299,compare:349,stock:600,catIdx:12,type:'grocery' },
  { name:'MTR Instant Upma Ready Mix 400g',brand:'MTR',price:89,compare:109,stock:1000,catIdx:12,type:'grocery' },
  { name:'Everest Kitchen King Masala 100g',brand:'Everest',price:99,compare:129,stock:1200,catIdx:12,type:'grocery' },
  { name:'Saffola Gold Refined Oil 1 Litre',brand:'Saffola',price:299,compare:349,stock:700,catIdx:12,type:'grocery' },
  // Automotive
  { name:'Bosch Windshield Wiper Blade Set',brand:'Bosch',price:799,compare:999,stock:200,catIdx:13,type:'automotive' },
  { name:'Vega Crux Motorcycle Helmet ISI Certified',brand:'Vega',price:1299,compare:1799,stock:150,catIdx:13,type:'automotive' },
  { name:'3M Auto Specialty Car Pressure Wash',brand:'3M',price:349,compare:449,stock:300,catIdx:13,type:'automotive' },
  { name:'Carmate Polyester Car Seat Cover Set',brand:'Carmate',price:1999,compare:2999,stock:100,catIdx:13,type:'automotive' },
  { name:'AutoSun Full HD 1080P Dash Cam',brand:'AutoSun',price:2499,compare:3499,stock:80,catIdx:13,type:'automotive' },
  { name:'Michelin Digital Tyre Inflator',brand:'Michelin',price:1499,compare:1999,stock:120,catIdx:13,type:'automotive' },
  // Watches & Accessories
  { name:'Titan Kairos 45mm Smart Watch',brand:'Titan',price:14999,compare:18999,stock:60,catIdx:14,type:'watches' },
  { name:'Fastrack Reflex Beat Smart Watch',brand:'Fastrack',price:3999,compare:4999,stock:150,catIdx:14,type:'watches' },
  { name:'Casio G-Shock GA-2100 Analog-Digital Watch',brand:'Casio',price:12999,compare:15999,stock:50,catIdx:14,type:'watches' },
  { name:'Fossil Men Quartz Chronograph Watch',brand:'Fossil',price:9999,compare:12999,stock:40,catIdx:14,type:'watches' },
  { name:'HMT Pilot Classic Analog Watch',brand:'HMT',price:2499,compare:3499,stock:80,catIdx:14,type:'watches' },
  { name:'Wildcraft Leather Bifold Wallet',brand:'Wildcraft',price:999,compare:1499,stock:200,catIdx:14,type:'watches' },
  { name:'Baggit PU Tote Handbag',brand:'Baggit',price:2499,compare:3499,stock:90,catIdx:14,type:'watches' },
  { name:'Peter England Genuine Leather Belt',brand:'Peter England',price:799,compare:1199,stock:250,catIdx:14,type:'watches' },
  { name:'Voyage Aviator Sunglasses UV400',brand:'Voyage',price:499,compare:799,stock:300,catIdx:14,type:'watches' },
  { name:'American Tourister Spinner 68cm Trolley Bag',brand:'American Tourister',price:5999,compare:8999,stock:50,catIdx:14,type:'watches' },
];

const PRODUCT_TAGS = {
  electronics: ['tech','gadget','smart','wireless','portable','4k','premium','bestseller'],
  clothing: ['fashion','trendy','casual','formal','ethnic','cotton','comfortable'],
  footwear: ['comfortable','durable','sports','casual','formal','leather'],
  home: ['kitchen','home','durable','quality','essential','premium'],
  books: ['bestseller','must-read','motivational','indian-author','classic'],
  sports: ['fitness','health','outdoor','professional','training'],
  beauty: ['skincare','organic','natural','herbal','paraben-free'],
  toys: ['kids','educational','fun','creative','safe'],
  grocery: ['organic','healthy','natural','traditional','premium'],
  automotive: ['car','bike','safety','quality','accessories'],
  watches: ['fashion','premium','gifting','casual','smart'],
};

const COUPON_TEMPLATES = [
  { code:'WELCOME10',type:'percentage',value:10,min:500,maxDisc:100,limit:500,perUser:1 },
  { code:'FLAT200',type:'flat',value:200,min:999,maxDisc:null,limit:300,perUser:2 },
  { code:'DIWALI30',type:'percentage',value:30,min:2000,maxDisc:1500,limit:200,perUser:1 },
  { code:'HOLI25',type:'percentage',value:25,min:1500,maxDisc:1000,limit:250,perUser:1 },
  { code:'SAVE50',type:'percentage',value:50,min:5000,maxDisc:2500,limit:100,perUser:1 },
  { code:'FLAT500',type:'flat',value:500,min:2499,maxDisc:null,limit:150,perUser:1 },
  { code:'SUMMER15',type:'percentage',value:15,min:799,maxDisc:500,limit:400,perUser:2 },
  { code:'WINTER20',type:'percentage',value:20,min:1199,maxDisc:800,limit:300,perUser:1 },
  { code:'MEGA40',type:'percentage',value:40,min:3000,maxDisc:2000,limit:100,perUser:1 },
  { code:'NEW5',type:'percentage',value:5,min:299,maxDisc:50,limit:1000,perUser:3 },
  { code:'DEAL100',type:'flat',value:100,min:599,maxDisc:null,limit:500,perUser:2 },
  { code:'OFFER20',type:'percentage',value:20,min:999,maxDisc:600,limit:350,perUser:1 },
  { code:'FEST35',type:'percentage',value:35,min:2500,maxDisc:1750,limit:200,perUser:1 },
  { code:'SALE10',type:'percentage',value:10,min:499,maxDisc:300,limit:600,perUser:3 },
  { code:'FLAT150',type:'flat',value:150,min:799,maxDisc:null,limit:400,perUser:2 },
];

const ORDER_STATUSES = ['pending','confirmed','processing','shipped','out_for_delivery','delivered','canceled','returned'];
const ORDER_WEIGHTS  = [5, 8, 10, 15, 10, 40, 8, 4];

const CANCEL_REASONS = [
  'Changed my mind','Found a better deal elsewhere','Ordered by mistake',
  'Delivery taking too long','No longer needed','Product not available',
];
const RETURN_REASONS = [
  'Damaged product','Defective product','Incorrect item',
  'No longer needed','Better price available','Other',
];

const REVIEW_TITLES = [
  'Excellent product!','Great value for money','Highly recommended','Good quality',
  'Superb purchase','Amazing product','Worth every rupee','Very satisfied',
  'Good but could be better','Decent quality','Premium quality',
  'Fast delivery, great product','Best in class','Perfect gift','Will order again',
];
const REVIEW_COMMENTS = [
  'Product works exactly as described. Very happy with this purchase.',
  'Excellent build quality. Would definitely recommend to friends and family.',
  'Great value for money. Works perfectly and looks premium.',
  'Delivery was fast and packaging was neat. Product is exactly as shown.',
  'Very good product. Using it daily and absolutely no issues.',
  'Using this for 2 months now, no complaints at all. Highly satisfied.',
  'Good quality. The colour matches exactly with what was shown in pictures.',
  'Perfect fit. Comfortable to use. Will definitely order again.',
  'The product is okay but delivery took a bit longer than expected.',
  'Slightly different from expectations but otherwise a decent product.',
  'Premium feel. Worth the price. No regrets buying it.',
  'Amazing quality. My whole family loved it. Great purchase overall.',
  'Good product but outer packaging could be improved. Product itself is fine.',
  'Excellent customer service. Product is absolutely top notch.',
  'Value for money. Works great. I recommend this to everyone.',
];

const NOTIF = {
  order: [
    { title:'Order Confirmed!', body:'Your order {id} has been confirmed and is being processed.' },
    { title:'Order Shipped', body:'Great news! Your order {id} is on its way to you.' },
    { title:'Out for Delivery', body:'Your order {id} will be delivered today. Please stay available.' },
    { title:'Order Delivered', body:'Your order {id} has been delivered. Enjoy your purchase!' },
    { title:'Order Cancelled', body:'Your order {id} has been successfully cancelled. Refund initiated.' },
    { title:'Refund Initiated', body:'Refund for order {id} has been initiated. Expect it in 5-7 days.' },
  ],
  promo: [
    { title:'Diwali Sale is LIVE! 🪔', body:'Get up to 70% off on top brands. Limited time offer.' },
    { title:'Weekend Special Deals', body:'Flat ₹200 off on orders above ₹999. Use code: FLAT200' },
    { title:'New Arrivals', body:'Check out the latest additions to our collection!' },
    { title:'Flash Sale Alert ⚡', body:'Massive discounts for the next 2 hours only. Shop now!' },
    { title:'Exclusive Member Offer', body:'As a valued member, enjoy an extra 10% off this weekend.' },
  ],
  system: [
    { title:'Profile Updated', body:'Your profile has been updated successfully.' },
    { title:'Password Changed', body:'Your account password was changed. Contact support if not you.' },
    { title:'Welcome to ShopApp!', body:'Thanks for joining. Start exploring thousands of products.' },
    { title:'New Login Detected', body:'A new login was detected on your account from a new device.' },
  ],
  review: [
    { title:'Rate Your Purchase', body:'How was your recent purchase? Share your experience with others.' },
    { title:'Your Review is Live', body:'Your review has been approved and is now visible on the product page.' },
  ],
};

// ─── Inline Schemas (for seed — bypasses pre-save hooks intentionally) ─────────
const userSchema = new mongoose.Schema({
  userId:String, name:String, email:String, phone:String, password:String,
  avatar:String, role:{type:String,default:'user'}, isVerified:{type:Boolean,default:false},
  isActive:{type:Boolean,default:true},
  otp:{ code:String, expiresAt:Date },
  refreshTokens:[String],
  defaultAddress:mongoose.Schema.Types.ObjectId,
},{ timestamps:true });

const categorySchema = new mongoose.Schema({
  categoryId:String, name:String, slug:String, description:String, image:String,
  parent:{ type:mongoose.Schema.Types.ObjectId, default:null },
  isActive:{ type:Boolean, default:true },
},{ timestamps:true });

const productSchema = new mongoose.Schema({
  productId:String, name:String, slug:String, description:String, shortDescription:String,
  category:mongoose.Schema.Types.ObjectId, brand:String,
  price:Number, compareAtPrice:Number,
  discount:{ type:{ type:String }, value:Number },
  images:[{ url:String, publicId:String }], thumbnail:String,
  stock:Number, lowStockThreshold:{ type:Number, default:5 }, sku:String,
  variants:[{ name:String, options:[String] }],
  specifications:[{ key:String, value:String }],
  tags:[String], avgRating:{ type:Number, default:0 }, ratingCount:{ type:Number, default:0 },
  isFeatured:{ type:Boolean, default:false },
  isActive:{ type:Boolean, default:true },
  status:{ type:String, default:'published' },
},{ timestamps:true });

const addressSchema = new mongoose.Schema({
  addressId:String, user:mongoose.Schema.Types.ObjectId,
  fullName:String, phone:String, addressLine1:String, addressLine2:String,
  city:String, state:String, pincode:String, country:{ type:String, default:'India' },
  type:{ type:String, default:'home' }, isDefault:{ type:Boolean, default:false },
},{ timestamps:true });

const couponSchema = new mongoose.Schema({
  couponId:String, code:String, type:String, value:Number,
  minOrderAmount:{ type:Number, default:0 }, maxDiscount:Number,
  usageLimit:Number, usedCount:{ type:Number, default:0 }, perUserLimit:{ type:Number, default:1 },
  usedBy:[{ user:mongoose.Schema.Types.ObjectId, usedAt:Date, _id:false }],
  validFrom:Date, validUntil:Date, isActive:{ type:Boolean, default:true },
  applicableCategories:[mongoose.Schema.Types.ObjectId],
},{ timestamps:true });

const cartSchema = new mongoose.Schema({
  user:{ type:mongoose.Schema.Types.ObjectId, unique:true },
  items:[{
    product:mongoose.Schema.Types.ObjectId, quantity:Number, price:Number,
    variant:mongoose.Schema.Types.Mixed, _id:false,
  }],
  coupon:mongoose.Schema.Types.ObjectId,
  subtotal:{ type:Number, default:0 }, discount:{ type:Number, default:0 },
  tax:{ type:Number, default:0 }, total:{ type:Number, default:0 },
},{ timestamps:true });

const wishlistSchema = new mongoose.Schema({
  user:mongoose.Schema.Types.ObjectId,
  product:mongoose.Schema.Types.ObjectId,
},{ timestamps:true });

const orderSchema = new mongoose.Schema({
  orderId:String, user:mongoose.Schema.Types.ObjectId,
  items:[{
    product:mongoose.Schema.Types.ObjectId, name:String, image:String,
    price:Number, quantity:Number, variant:mongoose.Schema.Types.Mixed, _id:false,
  }],
  shippingAddress:{ fullName:String, phone:String, addressLine1:String, addressLine2:String,
    city:String, state:String, pincode:String, country:String },
  status:{ type:String, default:'pending' },
  statusHistory:[{ status:String, timestamp:Date, note:String, _id:false }],
  subtotal:Number, discount:{ type:Number, default:0 }, tax:{ type:Number, default:0 },
  shippingCharge:{ type:Number, default:0 }, total:Number,
  coupon:{ code:String, discount:Number },
  payment:mongoose.Schema.Types.ObjectId, trackingNumber:String,
  estimatedDelivery:Date, cancelReason:String, returnReason:String,
},{ timestamps:true });

const paymentSchema = new mongoose.Schema({
  paymentId:String, order:mongoose.Schema.Types.ObjectId, user:mongoose.Schema.Types.ObjectId,
  razorpayOrderId:String, razorpayPaymentId:String, razorpaySignature:String,
  method:String, amount:Number, currency:{ type:String, default:'INR' },
  status:{ type:String, default:'pending' },
  refundId:String, refundAmount:Number, refundStatus:String,
},{ timestamps:true });

const reviewSchema = new mongoose.Schema({
  reviewId:String, user:mongoose.Schema.Types.ObjectId, product:mongoose.Schema.Types.ObjectId,
  order:mongoose.Schema.Types.ObjectId, rating:Number, title:String, comment:String,
  images:[{ url:String, publicId:String }],
  isVerifiedPurchase:{ type:Boolean, default:false },
  isApproved:{ type:Boolean, default:true },
  helpfulCount:{ type:Number, default:0 },
},{ timestamps:true });

const notificationSchema = new mongoose.Schema({
  notificationId:String, user:mongoose.Schema.Types.ObjectId,
  type:String, title:String, body:String,
  data:{ type:mongoose.Schema.Types.Mixed, default:{} },
  isRead:{ type:Boolean, default:false },
},{ timestamps:true });

// ─── Models ───────────────────────────────────────────────────────────────────
const User         = mongoose.model('User',         userSchema);
const Category     = mongoose.model('Category',     categorySchema);
const Product      = mongoose.model('Product',      productSchema);
const Address      = mongoose.model('Address',      addressSchema);
const Coupon       = mongoose.model('Coupon',       couponSchema);
const Cart         = mongoose.model('Cart',         cartSchema);
const Wishlist     = mongoose.model('Wishlist',     wishlistSchema);
const Order        = mongoose.model('Order',        orderSchema);
const Payment      = mongoose.model('Payment',      paymentSchema);
const Review       = mongoose.model('Review',       reviewSchema);
const Notification = mongoose.model('Notification', notificationSchema);

// ─── Image helpers ────────────────────────────────────────────────────────────

// High-quality Unsplash images for the 15 root categories (index matches ROOT_CAT_DEFS order)
const ROOT_CAT_IMAGES = [
  'https://images.unsplash.com/photo-1498049794561-7780e7231661?w=400&h=300&fit=crop&auto=format&q=80', // 0 Electronics
  'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=400&h=300&fit=crop&auto=format&q=80', // 1 Mobile Phones
  'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=400&h=300&fit=crop&auto=format&q=80', // 2 Laptops & Computers
  'https://images.unsplash.com/photo-1617137968427-85924c800a22?w=400&h=300&fit=crop&auto=format&q=80', // 3 Men's Clothing
  'https://images.unsplash.com/photo-1490481700395-0ba0490b8f32?w=400&h=300&fit=crop&auto=format&q=80', // 4 Women's Clothing
  'https://images.unsplash.com/photo-1519457431-44ccd64a579b?w=400&h=300&fit=crop&auto=format&q=80', // 5 Kids' Clothing
  'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400&h=300&fit=crop&auto=format&q=80', // 6 Footwear
  'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=400&h=300&fit=crop&auto=format&q=80', // 7 Home & Kitchen
  'https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=400&h=300&fit=crop&auto=format&q=80', // 8 Books
  'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=400&h=300&fit=crop&auto=format&q=80', // 9 Sports & Fitness
  'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=400&h=300&fit=crop&auto=format&q=80', // 10 Beauty & Personal Care
  'https://images.unsplash.com/photo-1558618047-3c8c76ca7d13?w=400&h=300&fit=crop&auto=format&q=80', // 11 Toys & Games
  'https://images.unsplash.com/photo-1542838132-92c53300491e?w=400&h=300&fit=crop&auto=format&q=80', // 12 Grocery & Food
  'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=400&h=300&fit=crop&auto=format&q=80', // 13 Automotive
  'https://images.unsplash.com/photo-1523170335258-f5ed11844a49?w=400&h=300&fit=crop&auto=format&q=80', // 14 Watches & Accessories
];

// Per-type Unsplash photo pools for products — randomly picked per product instance
const PRODUCT_IMG_POOLS = {
  electronics: [
    '1498049794561-7780e7231661','1526738549149-8e07eca6c147','1593642632559-0c6d3fc62b89',
    '1550009158-9ebf69173e03','1581092921461-39b9d08a9b21','1519558260268-cde7e03a0152',
    '1468436385273-8abca6dfd8d3','1488590528505-98d2b5aba04b',
  ],
  clothing: [
    '1617137968427-85924c800a22','1490481700395-0ba0490b8f32','1441986300917-64674bd600d8',
    '1558618666-fcd25c85cd64','1445205170230-053b83016050','1512436991641-6745cae1ab43',
  ],
  footwear: [
    '1542291026-7eec264c27ff','1560769629-975ec94e6a86','1595950653106-bde9a64ad602',
    '1606107557195-0e29a4b5b4aa','1518002171953-a080ee817e1f',
  ],
  home: [
    '1556909114-f6e7ad7d3136','1556909172-54557c7e4fb7','1484154218962-a197022b5858',
    '1556909125-7e49c9c5b8d0','1565183928294-7063f23ce0f8',
  ],
  books: [
    '1481627834876-b7833e8f5570','1507003211169-0a1dd7228f2d','1524995997946-a1fafbe7de78',
    '1456513080510-7bf3a84b82f8','1519682337058-a94d519b4af7',
  ],
  sports: [
    '1517836357463-d25dfeac3438','1571019613454-1cb2f99b2d8b','1526506118085-60ce8714f8c5',
    '1517960413843-0aee8e2b3285','1599058917212-d750089bc07e',
  ],
  beauty: [
    '1522335789203-aabd1fc54bc9','1596462502278-27bfdc403348','1571781926291-c477ebfd024b',
    '1487412720507-e7ab37603c6f','1614859735294-fa88daf64f13',
  ],
  toys: [
    '1558618047-3c8c76ca7d13','1596461404969-9ae70f2830c1','1587654780519-d83fb69e6c7a',
    '1531489956451-20f3f3a16ae8','1556742031-c6961e8560b0',
  ],
  grocery: [
    '1542838132-92c53300491e','1608686207856-001b95cf60ca','1498837167922-ddd27525d352',
    '1519996529931-28324d5a630e','1601648461658-ce8adbb0b38b',
  ],
  automotive: [
    '1492144534655-ae79c964c9d7','1511919884226-fd3cad34687c','1544636331-9849-4e4d-8e89-18df7e351346',
    '1503376780353-7e6692767b70','1536241169820-c4b02b620f13',
  ],
  watches: [
    '1523170335258-f5ed11844a49','1547996160-81dfa63595aa','1576566588028-4147f3842f27',
    '1524592094714-0f0654e359b1','1434056886845-dac89ffe9b56',
  ],
};

const productImg = (type, w = 600, h = 600) => {
  const pool = PRODUCT_IMG_POOLS[type] || PRODUCT_IMG_POOLS.electronics;
  const id = pool[rand(0, pool.length - 1)];
  return `https://images.unsplash.com/photo-${id}?w=${w}&h=${h}&fit=crop&auto=format&q=80`;
};

const avatarImg = i => `https://api.dicebear.com/7.x/initials/svg?seed=${i}`;

// ─── Bulk upsert helper ─────────────────────────────────────────────────────
// Each doc carries a deterministic _id (see detIds above), so re-running the
// seed always targets the same 200 logical records per collection: existing
// records are updated in place via upsert, nothing is ever duplicated.
const summary = new Summary('Database seed');

async function insertBulk(Model, label, docs, requiredFields = []) {
  summary.processed += docs.length;

  const ops = [];
  for (const doc of docs) {
    const missing = requiredFields.filter((f) => doc[f] === undefined || doc[f] === null);
    if (missing.length > 0) {
      console.warn(`  ⚠ Skipping invalid ${label} doc (missing: ${missing.join(', ')})`);
      summary.failed++;
      continue;
    }
    const { _id, ...rest } = doc;
    ops.push({
      updateOne: {
        filter: { _id },
        update: { $set: rest },
        upsert: true,
      },
    });
  }

  if (ops.length === 0) {
    console.warn(`  ⚠ No valid ${label} docs to upsert`);
    return;
  }

  try {
    const result = await Model.collection.bulkWrite(ops, { ordered: false });
    const inserted = result.upsertedCount ?? 0;
    const updated = result.modifiedCount ?? 0;
    const skipped = (result.matchedCount ?? 0) - updated;
    summary.inserted += inserted;
    summary.updated += updated;
    summary.skipped += skipped;
    console.log(`${label}: ${inserted} inserted, ${updated} updated, ${skipped} unchanged`);
  } catch (err) {
    const failedCount = err.writeErrors?.length ?? ops.length;
    const okCount = ops.length - failedCount;
    summary.inserted += err.result?.upsertedCount ?? 0;
    summary.updated += err.result?.modifiedCount ?? 0;
    summary.failed += failedCount;
    console.error(`  ✗ ${label}: ${okCount} succeeded, ${failedCount} failed — ${err.message}`);
  }
}

// ─── MAIN ─────────────────────────────────────────────────────────────────────
async function seed() {

  // ─── Pre-generate ObjectIds ────────────────────────────────────────────────
  const userIds    = detIds('users', 200);
  const catIds     = detIds('categories', 200);
  const prodIds    = detIds('products', 200);
  const addrIds    = detIds('addresses', 200);
  const couponIds  = detIds('coupons', 200);
  const orderIds   = detIds('orders', 200);
  const payIds     = detIds('payments', 200);
  const reviewIds  = detIds('reviews', 200);
  const notifIds   = detIds('notifications', 200);
  const cartIds    = detIds('carts', 200);
  const wishIds    = detIds('wishlists', 200);

  // Hash password once — all users share Password@123
  const hashedPass = await bcrypt.hash('Password@123', 10);
  console.log('Passwords hashed');

  // ── 1. USERS ────────────────────────────────────────────────────────────────
  const usedEmails = new Set();
  const usedPhones = new Set();

  function uniqueEmail(name, i) {
    const base = slugify(name).replace(/-/g, '.') + i;
    let email = `${base}@gmail.com`;
    let c = 0;
    while (usedEmails.has(email)) email = `${base}${++c}@gmail.com`;
    usedEmails.add(email);
    return email;
  }

  function uniquePhone() {
    let ph;
    do { ph = `${pick(['6','7','8','9'])}${Array.from({length:9},()=>rand(0,9)).join('')}`; }
    while (usedPhones.has(ph));
    usedPhones.add(ph);
    return ph;
  }

  const now = Date.now();
  const users = userIds.map((uid, i) => {
    const isAdmin    = i < 10;
    const fname      = pick(FIRST_NAMES);
    const lname      = pick(LAST_NAMES);
    const name       = `${fname} ${lname}`;
    const isVerified = isAdmin ? true : (i < 150);   // 70% verified among users
    const isActive   = isAdmin ? true : (Math.random() < 0.80);
    const createdAt  = randDate(700);
    return {
      _id: uid,
      userId: genId('USR'),
      name,
      email: isAdmin && i === 0 ? 'admin@shopapp.com' : uniqueEmail(fname + lname, i),
      phone: uniquePhone(),
      password: hashedPass,
      avatar: avatarImg(i),
      role: isAdmin ? 'admin' : 'user',
      isVerified,
      isActive,
      refreshTokens: [],
      defaultAddress: addrIds[i],   // pre-set; address seeded to match
      createdAt,
      updatedAt: createdAt,
    };
  });

  await insertBulk(User, 'Users', users, ['userId', 'name', 'email', 'phone', 'password']);

  // ── 2. CATEGORIES ──────────────────────────────────────────────────────────
  const usedSlugs = new Set();
  function uniqueSlug(name) {
    let sl = slugify(name);
    let c = 2;
    while (usedSlugs.has(sl)) sl = slugify(name) + '-' + c++;
    usedSlugs.add(sl);
    return sl;
  }

  // First 15 = root categories (use curated Unsplash images); rest use picsum
  const categories = catIds.map((cid, i) => {
    const isRoot = i < 15;
    const def = isRoot ? ROOT_CAT_DEFS[i] : { name: SUB_CAT_NAMES[(i - 15) % SUB_CAT_NAMES.length] + (i > 15 + SUB_CAT_NAMES.length ? ` ${Math.floor(i/SUB_CAT_NAMES.length)}` : ''), desc: '' };
    const parentIdx = isRoot ? null : rand(0, 14);
    const slug = uniqueSlug(def.name);
    const createdAt = randDate(600);
    return {
      _id: cid,
      categoryId: genId('CAT'),
      name: def.name,
      slug,
      description: def.desc || `Browse our ${def.name} collection`,
      image: isRoot ? ROOT_CAT_IMAGES[i] : `https://picsum.photos/seed/cat${i + 1}/400/300`,
      parent: isRoot ? null : catIds[parentIdx],
      isActive: Math.random() > 0.05,
      createdAt,
      updatedAt: createdAt,
    };
  });

  await insertBulk(Category, 'Categories', categories, ['categoryId', 'name', 'slug']);

  // ── 3. PRODUCTS ────────────────────────────────────────────────────────────
  const usedSkus   = new Set();
  const usedPSlugs = new Set();

  function uniquePSlug(name) {
    let sl = slugify(name);
    let c = 2;
    while (usedPSlugs.has(sl)) sl = slugify(name) + '-' + c++;
    usedPSlugs.add(sl);
    return sl;
  }

  function uniqueSku(brand, i) {
    let sku = `${(brand || 'PRD').substring(0, 3).toUpperCase().replace(/[^A-Z]/g,'X')}-${String(i).padStart(4,'0')}`;
    let c = 0;
    while (usedSkus.has(sku)) sku = `${(brand||'PRD').substring(0,3).toUpperCase()}-${i}-${++c}`;
    usedSkus.add(sku);
    return sku;
  }

  // We have 150 defined products; fill remaining 50 by recycling with variants
  const extraProductNames = [
    { name:'Generic Wireless Earbuds Pro',brand:'Boat',price:1499,compare:2499,stock:300,catIdx:0,type:'electronics' },
    { name:'Smart RGB LED Strip Light 5m',brand:'Syska',price:899,compare:1299,stock:400,catIdx:7,type:'home' },
    { name:'Cotton Printed Bedsheet Double',brand:'Bombay Dyeing',price:799,compare:1199,stock:250,catIdx:7,type:'home' },
    { name:'Protein Shaker Bottle 700ml',brand:'Boldfit',price:299,compare:499,stock:500,catIdx:9,type:'sports' },
    { name:'Face Sheet Mask Pack of 5',brand:'Mamaearth',price:199,compare:299,stock:600,catIdx:10,type:'beauty' },
    { name:'Car Phone Holder Dashboard Mount',brand:'Portronics',price:349,compare:499,stock:400,catIdx:13,type:'automotive' },
    { name:'Stainless Steel Water Bottle 1L',brand:'Milton',price:399,compare:599,stock:350,catIdx:7,type:'home' },
    { name:'Kids Waterproof School Bag 30L',brand:'Skybags',price:1299,compare:1799,stock:200,catIdx:14,type:'watches' },
    { name:'Wooden Bookmark Set of 6',brand:'Handmade',price:199,compare:299,stock:800,catIdx:8,type:'books' },
    { name:'Cricket Batting Gloves',brand:'SG',price:799,compare:1099,stock:120,catIdx:9,type:'sports' },
    { name:'Face Roller Jade Stone',brand:'Mcaffeine',price:499,compare:699,stock:200,catIdx:10,type:'beauty' },
    { name:'Bluetooth OBD2 Car Scanner',brand:'AutoSun',price:1499,compare:1999,stock:80,catIdx:13,type:'automotive' },
    { name:'HDMI Cable 3m 4K',brand:'Portronics',price:299,compare:449,stock:500,catIdx:0,type:'electronics' },
    { name:'Plastic Fridge Organiser Set',brand:'Cello',price:599,compare:899,stock:300,catIdx:7,type:'home' },
    { name:'Anti-Dandruff Shampoo 400ml',brand:'Head & Shoulders',price:299,compare:379,stock:400,catIdx:10,type:'beauty' },
    { name:'Yoga Block Set of 2',brand:'Decathlon',price:699,compare:999,stock:150,catIdx:9,type:'sports' },
    { name:'Earphone Wired 3.5mm',brand:'Boat',price:399,compare:599,stock:700,catIdx:0,type:'electronics' },
    { name:'Terracotta Plant Pot Set',brand:'Ugaoo',price:499,compare:699,stock:200,catIdx:7,type:'home' },
    { name:'Detox Green Tea 20 Bags',brand:'Tetley',price:149,compare:199,stock:800,catIdx:12,type:'grocery' },
    { name:'Bicycle Riding Gloves',brand:'Decathlon',price:399,compare:599,stock:150,catIdx:9,type:'sports' },
    { name:'Acrylic Colour Set 12 Shades',brand:'Camel',price:299,compare:399,stock:300,catIdx:11,type:'toys' },
    { name:'Mosquito Racket Bat Rechargeable',brand:'HIT',price:499,compare:699,stock:250,catIdx:7,type:'home' },
    { name:'Reading Glasses +2.0 Power',brand:'Voyage',price:299,compare:499,stock:200,catIdx:14,type:'watches' },
    { name:'Ankle Socks Pack of 6',brand:'Puma',price:399,compare:599,stock:400,catIdx:6,type:'footwear' },
    { name:'Instant Noodles 12 Pack',brand:'Maggi',price:149,compare:179,stock:1000,catIdx:12,type:'grocery' },
    { name:'Bamboo Toothbrush Pack of 4',brand:'Mamaearth',price:199,compare:299,stock:500,catIdx:10,type:'beauty' },
    { name:'Kids Colouring Book Set',brand:'Navneet',price:99,compare:149,stock:600,catIdx:11,type:'toys' },
    { name:'Car Sunshade Front Windshield',brand:'Carmate',price:499,compare:699,stock:200,catIdx:13,type:'automotive' },
    { name:'Handmade Scented Candle Set',brand:'Soy Bloom',price:599,compare:799,stock:150,catIdx:7,type:'home' },
    { name:'Mini USB Desk Fan',brand:'Portronics',price:799,compare:1099,stock:250,catIdx:0,type:'electronics' },
    { name:'Waterproof Hiking Trekking Backpack 50L',brand:'Wildcraft',price:3499,compare:4999,stock:60,catIdx:14,type:'watches' },
    { name:'Casein Protein 1kg',brand:'MuscleBlaze',price:2499,compare:3299,stock:80,catIdx:9,type:'sports' },
    { name:'Wooden Chess Set',brand:'Funskool',price:699,compare:999,stock:180,catIdx:11,type:'toys' },
    { name:'Eye Cream Anti-Dark Circle',brand:'Plum',price:449,compare:599,stock:200,catIdx:10,type:'beauty' },
    { name:'Car Dashboard Mat Anti-Slip',brand:'Autotrends',price:199,compare:299,stock:400,catIdx:13,type:'automotive' },
    { name:'Plant-Based Protein Powder 500g',brand:'Oziva',price:1499,compare:1999,stock:100,catIdx:9,type:'sports' },
    { name:'Couple Matching Wrist Watches',brand:'Fastrack',price:4999,compare:6499,stock:50,catIdx:14,type:'watches' },
    { name:'Non-Stick Roti Maker 900W',brand:'Prestige',price:1499,compare:1999,stock:120,catIdx:7,type:'home' },
    { name:'Mens Formal Socks Pack of 5',brand:'Park Avenue',price:299,compare:449,stock:500,catIdx:6,type:'footwear' },
    { name:'Kids Maths Activity Book',brand:'Navneet',price:79,compare:99,stock:800,catIdx:8,type:'books' },
    { name:'Magnetic Phone Holder Car Vent',brand:'Portronics',price:249,compare:399,stock:600,catIdx:13,type:'automotive' },
    { name:'Double Rope Skipping for Kids',brand:'Cosco',price:199,compare:299,stock:400,catIdx:9,type:'sports' },
    { name:'Vitamin C Effervescent Tablets',brand:'Limcee',price:149,compare:199,stock:1000,catIdx:10,type:'beauty' },
    { name:'Sticker Book Animals 500 Stickers',brand:'Ekta',price:99,compare:149,stock:700,catIdx:11,type:'toys' },
    { name:'Printed Wall Calendar 2025',brand:'Lang',price:199,compare:249,stock:500,catIdx:7,type:'home' },
    { name:'Safety Helmet For Bike Riding',brand:'Steelbird',price:999,compare:1299,stock:150,catIdx:13,type:'automotive' },
    { name:'Compression Running Leggings',brand:'Puma',price:1499,compare:2199,stock:120,catIdx:9,type:'sports' },
    { name:'Ceramic Coffee Mug 350ml',brand:'Nestasia',price:399,compare:549,stock:300,catIdx:7,type:'home' },
    { name:'Mens Striped Polo T-Shirt',brand:'U.S. Polo Assn.',price:999,compare:1499,stock:200,catIdx:3,type:'clothing' },
    { name:'Womens Palazzo Pants',brand:'W',price:799,compare:1199,stock:180,catIdx:4,type:'clothing' },
  ];

  const allProductDefs = [...PRODUCT_DEFS, ...extraProductNames].slice(0, 200);

  const products = prodIds.map((pid, i) => {
    const def = allProductDefs[i % allProductDefs.length];
    const name = i < allProductDefs.length ? def.name : `${def.name} V${Math.floor(i/allProductDefs.length)+2}`;
    const catIdx = Math.min(def.catIdx, catIds.length - 1);
    const catId = catIds[catIdx];
    const imgUrl = productImg(def.type);
    const rating = parseFloat((rand(35, 50) / 10).toFixed(1));
    const ratingCount = rand(5, 850);
    const isFeatured = i < 20;
    const createdAt = randDate(500);
    const discountPct = def.compare > def.price
      ? Math.round((1 - def.price / def.compare) * 100) : 0;

    return {
      _id: pid,
      productId: genId('PRD'),
      name,
      slug: uniquePSlug(name),
      description: `${name} - ${def.brand}. High quality product available at the best price. Perfect for daily use. Trusted by thousands of customers across India.`,
      shortDescription: `${name} by ${def.brand}. Best in class quality.`,
      category: catId,
      brand: def.brand,
      price: def.price,
      compareAtPrice: def.compare,
      discount: discountPct > 0 ? { type: 'percentage', value: discountPct } : undefined,
      images: [
        { url: imgUrl, publicId: `products/prod_${i}_1` },
        { url: productImg(def.type), publicId: `products/prod_${i}_2` },
      ],
      thumbnail: imgUrl,
      stock: def.stock,
      lowStockThreshold: 5,
      sku: uniqueSku(def.brand, i + 1),
      variants: [],
      specifications: [
        { key: 'Brand', value: def.brand },
        { key: 'Category', value: def.type },
      ],
      tags: pickN(PRODUCT_TAGS[def.type] || PRODUCT_TAGS.electronics, rand(2, 5)),
      avgRating: rating,
      ratingCount,
      isFeatured,
      isActive: true,
      status: 'published',
      createdAt,
      updatedAt: createdAt,
    };
  });

  await insertBulk(Product, 'Products', products, ['productId', 'name', 'slug', 'category', 'price', 'sku']);

  // ── 4. ADDRESSES ───────────────────────────────────────────────────────────
  const addresses = addrIds.map((aid, i) => {
    const user = users[i];
    const cityDef = pick(CITIES);
    const addrType = pick(['home','home','home','work','other']);
    const createdAt = randDate(600);
    return {
      _id: aid,
      addressId: genId('ADR'),
      user: userIds[i],
      fullName: user.name,
      phone: user.phone,
      addressLine1: pick(ADDRESS_LINES),
      addressLine2: pick(ADDRESS_LINE2),
      city: cityDef.city,
      state: cityDef.state,
      pincode: pick(cityDef.pin),
      country: 'India',
      type: addrType,
      isDefault: true,
      createdAt,
      updatedAt: createdAt,
    };
  });

  await insertBulk(Address, 'Addresses', addresses, ['addressId', 'user', 'fullName', 'phone']);

  // ── 5. COUPONS ─────────────────────────────────────────────────────────────
  const usedCodes = new Set();
  const coupons = couponIds.map((cid, i) => {
    const tpl = COUPON_TEMPLATES[i % COUPON_TEMPLATES.length];
    let code = i < COUPON_TEMPLATES.length ? tpl.code : `${tpl.code}${i}`;
    while (usedCodes.has(code)) code = code + '_' + rand(1, 99);
    usedCodes.add(code);

    const validFrom = randDate(360);
    const validUntil = Math.random() > 0.25 ? futureDate(rand(30, 365)) : pastDate(rand(1, 60));
    const isActive = validUntil > new Date();
    const usedCount = rand(0, tpl.limit ? Math.min(tpl.limit - 1, 80) : 80);
    const createdAt = validFrom;
    return {
      _id: cid,
      couponId: genId('CPN'),
      code,
      type: tpl.type,
      value: tpl.value,
      minOrderAmount: tpl.min,
      maxDiscount: tpl.maxDisc || undefined,
      usageLimit: tpl.limit,
      usedCount,
      perUserLimit: tpl.perUser,
      usedBy: [],
      validFrom,
      validUntil,
      isActive,
      applicableCategories: [],
      createdAt,
      updatedAt: createdAt,
    };
  });

  await insertBulk(Coupon, 'Coupons', coupons, ['couponId', 'code', 'type', 'value']);

  // ── 6. ORDERS + PAYMENTS ───────────────────────────────────────────────────
  // Build a list of which user gets which order
  // Verified users (10-149) can place orders; distribute 200 orders among them
  const orderableUserIdxs = users
    .map((u, i) => ({ u, i }))
    .filter(({ u }) => u.isVerified && u.isActive)
    .map(({ i }) => i);

  const orderDocs   = [];
  const paymentDocs = [];

  for (let i = 0; i < 200; i++) {
    const userIdx  = orderableUserIdxs[i % orderableUserIdxs.length];
    const userId   = userIds[userIdx];
    const addr     = addresses[userIdx];
    const status   = pickWeighted(ORDER_STATUSES, ORDER_WEIGHTS);
    const method   = Math.random() < 0.55 ? 'razorpay' : 'cod';

    // 1-4 items per order
    const numItems = rand(1, 4);
    const chosenProds = pickN(prodIds, numItems);
    const orderItems = chosenProds.map(pid => {
      const p = products.find(pr => pr._id.equals(pid));
      const qty = rand(1, 3);
      return {
        product: pid,
        name: p.name,
        image: p.thumbnail,
        price: p.price,
        quantity: qty,
      };
    });

    const subtotal = orderItems.reduce((s, it) => s + it.price * it.quantity, 0);
    const hasCoupon = Math.random() < 0.30;
    const discount = hasCoupon ? Math.min(Math.round(subtotal * 0.1), 500) : 0;
    const taxable = Math.max(0, subtotal - discount);
    const tax = Math.round(taxable * 0.18);
    const total = taxable + tax;

    const orderCreatedAt = randDate(500);

    // Build status history
    const statusHistory = [{ status: 'pending', timestamp: orderCreatedAt, note: 'Order placed' }];
    const statusFlow = ['pending','confirmed','processing','shipped','out_for_delivery','delivered'];
    const statusIdx = statusFlow.indexOf(status);
    if (statusIdx > 0) {
      for (let s = 1; s <= statusIdx; s++) {
        statusHistory.push({
          status: statusFlow[s],
          timestamp: new Date(orderCreatedAt.getTime() + s * rand(3600000, 86400000)),
          note: '',
        });
      }
    }
    if (status === 'canceled') statusHistory.push({ status:'canceled', timestamp: new Date(orderCreatedAt.getTime() + 3600000), note: pick(CANCEL_REASONS) });
    if (status === 'returned') {
      for (let s = 1; s < statusFlow.length; s++) statusHistory.push({ status: statusFlow[s], timestamp: new Date(orderCreatedAt.getTime() + s * 86400000), note:'' });
      statusHistory.push({ status:'returned', timestamp: new Date(orderCreatedAt.getTime() + 8 * 86400000), note: pick(RETURN_REASONS) });
    }

    const trackingNumber = ['shipped','out_for_delivery','delivered'].includes(status)
      ? `IND${rand(100000000, 999999999)}` : undefined;
    const estimatedDelivery = ['shipped','out_for_delivery'].includes(status)
      ? futureDate(rand(1, 5)) : undefined;

    // Payment status
    let payStatus = 'pending';
    if (['confirmed','processing','shipped','out_for_delivery','delivered'].includes(status)) payStatus = 'paid';
    if (status === 'canceled') payStatus = method === 'razorpay' ? 'refunded' : 'pending';
    if (status === 'returned') payStatus = 'refunded';

    const razorpayOrderId  = method === 'razorpay' ? `order_${rand(1e14, 9e14)}` : undefined;
    const razorpayPaymentId = (method === 'razorpay' && payStatus === 'paid') ? `pay_${rand(1e14, 9e14)}` : undefined;

    const payDoc = {
      _id: payIds[i],
      paymentId: genId('PAY'),
      order: orderIds[i],
      user: userId,
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature: razorpayPaymentId ? `sig_${rand(1e14, 9e14)}` : undefined,
      method,
      amount: total,
      currency: 'INR',
      status: payStatus,
      refundId: payStatus === 'refunded' ? `rfnd_${rand(1e14, 9e14)}` : undefined,
      refundAmount: payStatus === 'refunded' ? total : undefined,
      refundStatus: payStatus === 'refunded' ? 'processed' : undefined,
      createdAt: orderCreatedAt,
      updatedAt: orderCreatedAt,
    };

    const orderDoc = {
      _id: orderIds[i],
      orderId: genId('ORD'),
      user: userId,
      items: orderItems,
      shippingAddress: {
        fullName: addr.fullName,
        phone: addr.phone,
        addressLine1: addr.addressLine1,
        addressLine2: addr.addressLine2,
        city: addr.city,
        state: addr.state,
        pincode: addr.pincode,
        country: 'India',
      },
      status,
      statusHistory,
      subtotal,
      discount,
      tax,
      shippingCharge: 0,
      total,
      coupon: hasCoupon ? { code: pick(coupons).code, discount } : undefined,
      payment: payIds[i],
      trackingNumber,
      estimatedDelivery,
      cancelReason: status === 'canceled' ? pick(CANCEL_REASONS) : undefined,
      returnReason: status === 'returned' ? pick(RETURN_REASONS) : undefined,
      createdAt: orderCreatedAt,
      updatedAt: orderCreatedAt,
    };

    orderDocs.push(orderDoc);
    paymentDocs.push(payDoc);
  }

  await insertBulk(Order, 'Orders', orderDocs, ['orderId', 'user', 'items', 'total']);
  await insertBulk(Payment, 'Payments', paymentDocs, ['paymentId', 'order', 'user', 'amount']);

  // ── 7. CARTS ───────────────────────────────────────────────────────────────
  // Track used cartIds to avoid duplicates in seed data
  const usedCartIds = new Set();
  const carts = cartIds.map((cid, i) => {
    const userId = userIds[i];
    const numItems = rand(0, 5);
    const items = [];
    const chosenProds = pickN([...Array(200).keys()], numItems);
    for (const pi of chosenProds) {
      const p = products[pi];
      const qty = rand(1, 3);
      // Store productId (custom string), name, thumbnail as snapshot — no ObjectId ref
      items.push({
        productId: p.productId,
        name: p.name,
        thumbnail: p.thumbnail || null,
        quantity: qty,
        price: p.price,
      });
    }
    const subtotal = items.reduce((s, it) => s + it.price * it.quantity, 0);
    const tax = Math.round(subtotal * 0.18);
    const total = subtotal + tax;
    const createdAt = randDate(90);
    let cartId;
    do { cartId = genNumericId('CART'); } while (usedCartIds.has(cartId));
    usedCartIds.add(cartId);
    return {
      _id: cid,
      cartId,
      user: userId,
      items,
      subtotal,
      discount: 0,
      tax,
      total,
      createdAt,
      updatedAt: createdAt,
    };
  });

  await insertBulk(Cart, 'Carts', carts, ['cartId', 'user']);

  // ── 8. WISHLISTS ───────────────────────────────────────────────────────────
  // Each user i wishlists product (i + offset) % 200 — guarantees unique (user,product)
  const usedWishIds = new Set();
  const wishlists = wishIds.map((wid, i) => {
    const productIdx = (i + 73) % 200;  // offset 73 ensures no user wishlists their own-index product
    const createdAt = randDate(400);
    let wishlistId;
    do { wishlistId = genNumericId('WISH'); } while (usedWishIds.has(wishlistId));
    usedWishIds.add(wishlistId);
    return {
      _id: wid,
      wishlistId,
      user: userIds[i],
      product: prodIds[productIdx],
      createdAt,
      updatedAt: createdAt,
    };
  });

  await insertBulk(Wishlist, 'Wishlists', wishlists, ['wishlistId', 'user', 'product']);

  // ── 9. REVIEWS ─────────────────────────────────────────────────────────────
  // user[i] reviews product[i] — all unique (user, product) pairs
  const deliveredOrders = orderDocs.filter(o => o.status === 'delivered');

  const reviews = reviewIds.map((rid, i) => {
    const userIdx = i % 200;
    const prodIdx = i % 200;
    const rating = rand(35, 50) / 10;
    const ratingInt = Math.round(rating);
    const isVerified = deliveredOrders.some(o =>
      o.user.equals(userIds[userIdx]) && o.items.some(it => it.product.equals(prodIds[prodIdx]))
    );
    const linkedOrder = deliveredOrders.length > 0
      ? deliveredOrders[i % deliveredOrders.length]._id
      : orderIds[i % 200];
    const isApproved = Math.random() > 0.10;
    const createdAt = randDate(365);
    return {
      _id: rid,
      reviewId: genId('REV'),
      user: userIds[userIdx],
      product: prodIds[prodIdx],
      order: linkedOrder,
      rating: ratingInt,
      title: pick(REVIEW_TITLES),
      comment: pick(REVIEW_COMMENTS),
      images: [],
      isVerifiedPurchase: isVerified,
      isApproved,
      helpfulCount: rand(0, 45),
      createdAt,
      updatedAt: createdAt,
    };
  });

  await insertBulk(Review, 'Reviews', reviews, ['reviewId', 'user', 'product', 'rating']);

  // ── 10. NOTIFICATIONS ──────────────────────────────────────────────────────
  const notifTypes = ['order','order','order','promo','promo','system','review'];
  const notifications = notifIds.map((nid, i) => {
    const userIdx = i % 200;
    const type = pick(notifTypes);
    const templates = NOTIF[type];
    const tpl = pick(templates);
    const orderId = orderDocs[i % 200]?.orderId || 'ORD-XXXXXX';
    const title = tpl.title;
    const body = tpl.body.replace('{id}', orderId);
    const createdAt = randDate(180);
    return {
      _id: nid,
      notificationId: genId('NTF'),
      user: userIds[userIdx],
      type,
      title,
      body,
      data: type === 'order' ? { orderId } : {},
      isRead: Math.random() > 0.45,
      createdAt,
      updatedAt: createdAt,
    };
  });

  await insertBulk(Notification, 'Notifications', notifications, ['notificationId', 'user', 'type']);

  // ── Summary ────────────────────────────────────────────────────────────────
  console.log('\n✅ Seed complete!');
  console.log('────────────────────────────────────');
  console.log(`  Users         : ${users.length}  (10 admin, 190 regular)`);
  console.log(`  Categories    : ${categories.length}  (15 root + 185 sub)`);
  console.log(`  Products      : ${products.length}  (all published)`);
  console.log(`  Addresses     : ${addresses.length}`);
  console.log(`  Coupons       : ${coupons.length}`);
  console.log(`  Orders        : ${orderDocs.length}`);
  console.log(`  Payments      : ${paymentDocs.length}`);
  console.log(`  Carts         : ${carts.length}`);
  console.log(`  Wishlists     : ${wishlists.length}`);
  console.log(`  Reviews       : ${reviews.length}`);
  console.log(`  Notifications : ${notifications.length}`);
  console.log('────────────────────────────────────');
  console.log('\n🔑 Login credentials:');
  console.log('  Admin  : admin@shopapp.com / Password@123');
  console.log('  User   : (any seeded user email) / Password@123');

  summary.print();
}

runScript(seed);
