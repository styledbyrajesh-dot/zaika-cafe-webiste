// Menu data: 15 dishes (veg and non-veg) with ratings, protein, calories, ingredients and allergens.
const K=['id','n','c','p','v','pr','kc','rt','rv','lk','od','e','a','ing','t'];
const M=[
[1,'Paneer Tikka','Starters',260,1,18,290,4.5,812,92,1240,'🧀','dairy','Paneer, yogurt, bell pepper, onion, ginger-garlic, Kashmiri chilli','spicy protein light'],
[2,'Hara Bhara Kebab','Starters',220,1,9,210,4.2,356,86,610,'🥬','gluten','Spinach, green peas, potato, besan, cumin, green chilli','light healthy'],
[3,'Chicken Tikka','Starters',320,0,28,310,4.6,1045,94,1580,'🍗','dairy','Chicken, yogurt, ginger-garlic, Kashmiri chilli, lemon, chaat masala','spicy protein'],
[4,'Fish Amritsari','Starters',380,0,24,360,4.3,402,84,520,'🐟','gluten','Fish, gram flour, ajwain, lemon, green chutney','light protein'],
[5,'Paneer Makhani','Mains',320,1,20,480,4.6,1320,95,1960,'🍛','dairy,nuts','Paneer, tomato, butter, cream, cashew, fenugreek, garam masala','creamy comfort protein'],
[6,'Dal Makhani','Mains',280,1,15,390,4.5,990,93,1500,'🥣','dairy','Black lentils, kidney beans, butter, cream, tomato, ginger','creamy comfort warm'],
[7,'Butter Chicken','Mains',380,0,30,520,4.8,2210,97,2400,'🍗','dairy,nuts','Chicken, tomato, butter, cream, cashew, kasuri methi','creamy comfort rich protein celebrate'],
[8,'Mutton Rogan Josh','Mains',450,0,32,560,4.4,540,88,610,'🥩','','Mutton, Kashmiri chilli, yogurt, fennel, ginger, whole spices','spicy warm comfort protein'],
[9,'Veg Biryani','Mains',300,1,11,520,4.3,705,87,980,'🍚','dairy,nuts','Basmati rice, mixed vegetables, saffron, mint, fried onion, cashew','celebrate filling spicy'],
[10,'Chicken Biryani','Mains',360,0,26,610,4.7,1800,96,2100,'🍚','dairy','Basmati rice, chicken, saffron, mint, fried onion, yogurt','celebrate filling spicy protein'],
[11,'Garlic Naan','Breads',70,1,6,260,4.5,1500,94,3100,'🫓','gluten,dairy','Refined flour, garlic, butter, yogurt, coriander','comfort warm'],
[12,'Butter Roti','Breads',40,1,5,150,4.1,280,80,700,'🫓','gluten,dairy','Whole wheat flour, white butter','light'],
[13,'Mango Lassi','Drinks',130,1,7,220,4.6,1105,95,1650,'🥭','dairy','Mango pulp, yogurt, sugar, cardamom','sweet celebrate'],
[14,'Masala Chai','Drinks',60,1,3,90,4.4,620,90,1300,'☕','dairy','Tea, milk, ginger, cardamom, sugar','warm comfort'],
[15,'Gulab Jamun','Sweets',90,1,4,300,4.5,940,94,1420,'🍮','dairy,gluten,nuts','Khoya, flour, sugar syrup, cardamom, rose water','sweet celebrate comfort']
].map(r=>{const m=Object.fromEntries(K.map((k,i)=>[k,r[i]]));m.a=m.a?m.a.split(','):[];return m});
const topIds=(k,n=4)=>[...M].sort((a,b)=>b[k]-a[k]).slice(0,n).map(m=>m.id),BS=topIds('od'),ML=topIds('lk'),TR=topIds('rt');
const CATS=['All','Starters','Mains','Breads','Drinks','Sweets'];
