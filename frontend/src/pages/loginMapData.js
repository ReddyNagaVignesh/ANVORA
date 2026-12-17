// A snapshot of ANVORA's destinations for the login page map, taken from backend/data/destinations.js
// on 17 Dec 2026, so the login page draws instantly without waiting for the API.
// PINS: [slug, lat, lng] for every destination. TOUR: the stops the map travels through, north to south and east.

export const PINS = [["agra",27.18,78.01],["jaipur",26.91,75.79],["udaipur",24.59,73.71],["goa",15.49,73.83],["varanasi",25.32,82.97],["rishikesh",30.09,78.27],["manali",32.24,77.19],["leh-ladakh",34.15,77.58],["munnar",10.09,77.06],["alleppey",9.5,76.34],["hampi",15.34,76.46],["mysuru",12.3,76.64],["darjeeling",27.04,88.27],["andaman",11.99,92.99],["delhi",28.61,77.21],["mumbai",19.08,72.88],["amritsar",31.63,74.87],["puducherry",11.94,79.81],["shimla",31.1,77.17],["dharamshala",32.22,76.32],["dalhousie",32.53,75.98],["kasol",32.01,77.31],["spiti",32.23,78.07],["kasauli",30.9,76.96],["mussoorie",30.45,78.08],["nainital",29.39,79.45],["haridwar",29.95,78.16],["auli",30.53,79.57],["jim-corbett",29.4,79.13],["srinagar",34.09,74.79],["gulmarg",34.05,74.38],["pahalgam",34.01,75.19],["chandigarh",30.73,76.78],["lucknow",26.85,80.95],["ayodhya",26.8,82.2],["mathura-vrindavan",27.58,77.7],["prayagraj",25.44,81.85],["jodhpur",26.28,73.02],["jaisalmer",26.91,70.92],["bikaner",28.02,73.31],["pushkar",26.49,74.56],["mount-abu",24.59,72.71],["ranthambore",26,76.35],["chittorgarh",24.88,74.63],["bundi",25.44,75.64],["ajmer",26.45,74.64],["khajuraho",24.85,79.93],["orchha",25.35,78.64],["gwalior",26.21,78.18],["bhopal",23.26,77.41],["ujjain",23.17,75.79],["mandu",22.34,75.42],["pachmarhi",22.47,78.41],["kanha",22.23,80.65],["bandhavgarh",23.7,80.96],["indore",22.72,75.86],["ahmedabad",23.02,72.57],["kutch",23.25,69.67],["dwarka",22.25,68.97],["somnath",20.89,70.4],["gir",21.17,70.6],["kevadia",21.84,73.72],["pune",18.52,73.86],["lonavala",18.75,73.41],["mahabaleshwar",17.93,73.66],["aurangabad",19.88,75.32],["nashik",20,73.79],["diu",20.72,70.99],["alibaug",18.64,72.87],["kolhapur",16.69,74.23],["vadodara",22.3,73.2],["bengaluru",12.98,77.59],["coorg",12.42,75.74],["chikmagalur",13.33,75.79],["gokarna",14.55,74.32],["udupi",13.34,74.75],["badami",15.92,75.68],["hyderabad",17.36,78.47],["chennai",13.08,80.28],["mahabalipuram",12.62,80.19],["madurai",9.93,78.12],["rameswaram",9.29,79.31],["kanyakumari",8.09,77.54],["ooty",11.41,76.7],["kodaikanal",10.23,77.48],["thanjavur",10.79,79.14],["tirupati",13.64,79.42],["visakhapatnam",17.69,83.29],["araku",18.33,82.87],["kochi",9.93,76.27],["thiruvananthapuram",8.52,76.94],["varkala",8.74,76.7],["kovalam",8.4,76.98],["thekkady",9.53,77.2],["wayanad",11.61,76.08],["kumarakom",9.6,76.43],["lakshadweep",10.85,72.19],["kolkata",22.57,88.37],["puri",19.8,85.82],["konark",19.89,86.1],["bhubaneswar",20.27,85.84],["sundarbans",22.17,88.82],["shantiniketan",23.68,87.68],["bodh-gaya",24.7,84.99],["rajgir",25.03,85.42],["gangtok",27.33,88.62],["pelling",27.18,88.14],["lachung",27.69,88.75],["shillong",25.58,91.89],["cherrapunji",25.28,91.72],["kaziranga",26.67,93.35],["guwahati",26.17,91.75],["tawang",27.59,91.87],["ziro",27.54,93.82],["kohima",25.67,94.1],["majuli",27,94.22],["imphal",24.81,93.94],["agartala",23.83,91.29]];

export const TOUR = [
  {
    "slug": "leh-ladakh",
    "name": "Leh Ladakh",
    "state": "Ladakh",
    "tagline": "The land of high passes",
    "best": "May to September",
    "image": "https://images.unsplash.com/photo-1581793745862-99fde7fa73d2?auto=format&fit=crop&w=480&q=70"
  },
  {
    "slug": "amritsar",
    "name": "Amritsar",
    "state": "Punjab",
    "tagline": "Golden Temple and Punjabi warmth",
    "best": "October to March",
    "image": "https://images.unsplash.com/photo-1588096344356-9b497caeeb64?auto=format&fit=crop&w=480&q=70"
  },
  {
    "slug": "delhi",
    "name": "Delhi",
    "state": "Delhi",
    "tagline": "Where empires meet the metro",
    "best": "October–November and February–March",
    "image": "https://images.unsplash.com/photo-1587474260584-136574528ed5?auto=format&fit=crop&w=480&q=70"
  },
  {
    "slug": "agra",
    "name": "Agra",
    "state": "Uttar Pradesh",
    "tagline": "Home of the Taj Mahal",
    "best": "October to March",
    "image": "https://images.unsplash.com/photo-1564507592333-c60657eea523?auto=format&fit=crop&w=480&q=70"
  },
  {
    "slug": "jaipur",
    "name": "Jaipur",
    "state": "Rajasthan",
    "tagline": "The Pink City of Rajasthan",
    "best": "October to March",
    "image": "https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=480&q=70"
  },
  {
    "slug": "jaisalmer",
    "name": "Jaisalmer",
    "state": "Rajasthan",
    "tagline": "The Golden City in the Thar",
    "best": "October to March",
    "image": "https://commons.wikimedia.org/wiki/Special:FilePath/Jaisalmer%2C%20India%2C%20Palace%2C%20Haveli.jpg?width=480"
  },
  {
    "slug": "kutch",
    "name": "Kutch (Bhuj)",
    "state": "Gujarat",
    "tagline": "White salt desert and craft villages",
    "best": "November to February",
    "image": "https://commons.wikimedia.org/wiki/Special:FilePath/Prag%20Mahal%20Bhuj.jpg?width=480"
  },
  {
    "slug": "udaipur",
    "name": "Udaipur",
    "state": "Rajasthan",
    "tagline": "The City of Lakes",
    "best": "September to March",
    "image": "https://images.unsplash.com/photo-1615836245337-f5b9b2303f10?auto=format&fit=crop&w=480&q=70"
  },
  {
    "slug": "mumbai",
    "name": "Mumbai",
    "state": "Maharashtra",
    "tagline": "The city that never sleeps",
    "best": "November to February",
    "image": "https://images.unsplash.com/photo-1570168007204-dfb528c6958f?auto=format&fit=crop&w=480&q=70"
  },
  {
    "slug": "goa",
    "name": "Goa",
    "state": "Goa",
    "tagline": "Sun, sand and Portuguese charm",
    "best": "November to March",
    "image": "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=480&q=70"
  },
  {
    "slug": "hampi",
    "name": "Hampi",
    "state": "Karnataka",
    "tagline": "Ruins of the Vijayanagara empire",
    "best": "October to February",
    "image": "https://images.unsplash.com/photo-1620766182966-c6eb5ed2b788?auto=format&fit=crop&w=480&q=70"
  },
  {
    "slug": "mysuru",
    "name": "Mysuru",
    "state": "Karnataka",
    "tagline": "The city of palaces",
    "best": "October to March",
    "image": "https://images.unsplash.com/photo-1600112356915-089abb8fc71a?auto=format&fit=crop&w=480&q=70"
  },
  {
    "slug": "alleppey",
    "name": "Alleppey",
    "state": "Kerala",
    "tagline": "Venice of the East",
    "best": "September to March",
    "image": "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=480&q=70"
  },
  {
    "slug": "kanyakumari",
    "name": "Kanyakumari",
    "state": "Tamil Nadu",
    "tagline": "Where three seas meet",
    "best": "October to March",
    "image": "https://commons.wikimedia.org/wiki/Special:FilePath/Kanyakumari%20Church%201.JPG?width=480"
  },
  {
    "slug": "madurai",
    "name": "Madurai",
    "state": "Tamil Nadu",
    "tagline": "Temple city that never sleeps",
    "best": "October to March",
    "image": "https://commons.wikimedia.org/wiki/Special:FilePath/Madurai%2C%20India.jpg?width=480"
  },
  {
    "slug": "puducherry",
    "name": "Puducherry",
    "state": "Puducherry",
    "tagline": "French Riviera of the East",
    "best": "October to March",
    "image": "https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=480&q=70"
  },
  {
    "slug": "andaman",
    "name": "Andaman Islands",
    "state": "Andaman & Nicobar",
    "tagline": "Turquoise water and coral reefs",
    "best": "November to April",
    "image": "https://images.unsplash.com/photo-1589979481223-deb893043163?auto=format&fit=crop&w=480&q=70"
  },
  {
    "slug": "puri",
    "name": "Puri",
    "state": "Odisha",
    "tagline": "Jagannath’s seaside home",
    "best": "October to March",
    "image": "https://commons.wikimedia.org/wiki/Special:FilePath/Shri_Jagannath_temple.jpg?width=480"
  },
  {
    "slug": "varanasi",
    "name": "Varanasi",
    "state": "Uttar Pradesh",
    "tagline": "The spiritual heart of India",
    "best": "October to March",
    "image": "https://images.unsplash.com/photo-1561359313-0639aad49ca6?auto=format&fit=crop&w=480&q=70"
  },
  {
    "slug": "darjeeling",
    "name": "Darjeeling",
    "state": "West Bengal",
    "tagline": "Queen of the Hills",
    "best": "March to May and October to November",
    "image": "https://images.unsplash.com/photo-1544634076-a90160ddf44c?auto=format&fit=crop&w=480&q=70"
  },
  {
    "slug": "gangtok",
    "name": "Gangtok",
    "state": "Sikkim",
    "tagline": "Hill capital facing Kanchenjunga",
    "best": "March to May and October to December",
    "image": "https://commons.wikimedia.org/wiki/Special:FilePath/Sikkim%20Gangtok.jpg?width=480"
  },
  {
    "slug": "kaziranga",
    "name": "Kaziranga",
    "state": "Assam",
    "tagline": "Home of the one-horned rhino",
    "best": "November to April",
    "image": "https://commons.wikimedia.org/wiki/Special:FilePath/Indian%20Rhinoceros%20Rhinoceros%20unicornis%20by%20Dr.%20Raju%20Kasambe%20%285%29.JPG?width=480"
  },
  {
    "slug": "shillong",
    "name": "Shillong",
    "state": "Meghalaya",
    "tagline": "Scotland of the East",
    "best": "October to May",
    "image": "https://commons.wikimedia.org/wiki/Special:FilePath/Shillong.jpg?width=480"
  }
];
