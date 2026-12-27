// Every genre, subgenre and item in the $20 draft. Each game deals 10 at random, and a rematch deals 10 others, so each subgenre needs 20 or more.
// A photo's filename comes from the item's name, without brackets: "Tony Stark (Iron Man)" -> tony-stark
export const genres = [
  { name: 'Movies/Shows', subgenres: [
    { id: 'hunger-games', name: 'Hunger Games', items: [
      'Katniss Everdeen', 'Peeta Mellark', 'Gale Hawthorne', 'Haymitch Abernathy', 'Effie Trinket', 'Finnick Odair', 'Johanna Mason', 'Rue',
      'Cato', 'President Snow', 'Primrose Everdeen', 'Cinna', 'Caesar Flickerman', 'Seneca Crane', 'Plutarch Heavensbee', 'Beetee Latier',
      'Alma Coin', 'Clove', 'Glimmer', 'Foxface', 'Mags', 'Lucy Gray Baird', 'Coriolanus Snow',
    ] },
    { id: 'harry-potter', name: 'Harry Potter', items: [
      'Harry Potter', 'Hermione Granger', 'Ron Weasley', 'Albus Dumbledore', 'Severus Snape', 'Draco Malfoy', 'Luna Lovegood', 'Sirius Black',
      'Rubeus Hagrid', 'Lord Voldemort', 'Minerva McGonagall', 'Ginny Weasley', 'Neville Longbottom', 'Molly Weasley', 'Arthur Weasley', 'Bill Weasley',
      'Fleur Delacour', 'Bellatrix Lestrange', 'Lucius Malfoy', 'Narcissa Malfoy', 'Remus Lupin', 'Nymphadora Tonks', 'Mad-Eye Moody', 'Dolores Umbridge',
      'Gilderoy Lockhart', 'Sybill Trelawney', 'Horace Slughorn', 'Filius Flitwick', 'Pomona Sprout', 'Peter Pettigrew', 'Cedric Diggory', 'Cho Chang',
      'Viktor Krum', 'Argus Filch', 'Vernon Dursley', 'Petunia Dursley', 'Dudley Dursley', 'Quirinus Quirrell', 'Barty Crouch Jr.', 'Rufus Scrimgeour',
      'Rita Skeeter', 'Moaning Myrtle', 'Nearly Headless Nick', 'Garrick Ollivander', 'Seamus Finnigan', 'Dean Thomas', 'Lavender Brown', 'Xenophilius Lovegood',
    ] },
    { id: 'marvel', name: 'Marvel', items: [
      'Tony Stark (Iron Man)', 'Steve Rogers (Captain America)', 'Thor Odinson (Thor)', 'Bruce Banner (Hulk)',
      'Natasha Romanoff (Black Widow)', 'Peter Parker (Spider-Man)', 'T\'Challa (Black Panther)', 'Stephen Strange (Doctor Strange)',
      'Wanda Maximoff (Scarlet Witch)', 'Loki Laufeyson (Loki)', 'Clint Barton (Hawkeye)', 'Vision',
      'Sam Wilson (Falcon)', 'James Buchanan Barnes (Winter Soldier)', 'James Rhodes (War Machine)', 'Scott Lang (Ant-Man)',
      'Carol Danvers (Captain Marvel)', 'Peter Quill (Star-Lord)', 'Gamora', 'Matt Murdock (Daredevil)',
      'Wade Wilson (Deadpool)', 'James Howlett (Wolverine)', 'Charles Xavier (Professor X)', 'Ororo Munroe (Storm)',
    ] },
  ] },
  { name: 'Food', subgenres: [
    { id: 'pizza', name: 'Pizza', items: [
      'Pepperoni', 'Mozzarella', 'Mushrooms', 'Italian Sausage', 'Bacon', 'Pineapple', 'Black Olives', 'Green Peppers',
      'Red Onions', 'Jalapeños', 'Ham', 'Anchovies', 'Basil', 'Parmesan', 'Ricotta', 'Feta',
      'Goat Cheese', 'Provolone', 'Prosciutto', 'Salami', 'Grilled Chicken', 'Meatballs', 'Ground Beef', 'Spinach',
      'Artichokes', 'Sun-Dried Tomatoes', 'Cherry Tomatoes', 'Garlic', 'Broccoli', 'Zucchini', 'Eggplant', 'Sweet Corn',
      'Banana Peppers', 'Shrimp', 'Pesto', 'Chili Flakes', 'Potato', 'Chorizo', 'Oregano', 'Cheddar Cheese',
      'Tomato Sauce', 'Fried Egg', 'Hot Sauce', 'Ranch',
    ] },
    { id: 'smoothie', name: 'Smoothie', items: [
      'Strawberry', 'Banana', 'Mango', 'Blueberry', 'Pineapple', 'Spinach', 'Peanut Butter', 'Greek Yogurt',
      'Avocado', 'Protein Powder', 'Raspberry', 'Blackberry', 'Cherry', 'Peach', 'Kiwi', 'Orange',
      'Apple', 'Pear', 'Papaya', 'Dragon Fruit', 'Watermelon', 'Cantaloupe', 'Grapes', 'Pomegranate',
      'Coconut', 'Lime', 'Lemon', 'Cranberry', 'Plum', 'Apricot', 'Kale', 'Cucumber',
      'Carrot', 'Beet', 'Ginger', 'Mint', 'Honey', 'Dates', 'Oats', 'Chia Seeds',
      'Almonds', 'Cocoa Powder', 'Matcha', 'Milk', 'Cinnamon',
    ] },
    { id: 'burger', name: 'Burger', items: [
      'Beef Patty', 'Cheddar Cheese', 'Bacon', 'Lettuce', 'Tomato', 'Pickles', 'Grilled Onions', 'Fried Egg',
      'Avocado', 'Burger Sauce', 'American Cheese', 'Swiss Cheese', 'Blue Cheese', 'Pepper Jack', 'Ketchup', 'Mustard',
      'Mayonnaise', 'Onion Rings', 'Jalapeños', 'Mushrooms', 'Brioche Bun', 'Sesame Bun', 'Fried Chicken', 'Veggie Patty',
      'Pulled Pork', 'Hash Brown', 'French Fries', 'Potato Chips', 'Coleslaw', 'Guacamole', 'Pineapple', 'Sriracha',
      'Sauerkraut', 'Gouda', 'Brie', 'Chili', 'Ham', 'Aioli', 'Red Onion', 'Hot Sauce',
      'Ranch', 'Pastrami', 'Salmon',
    ] },
  ] },
];

export const slug = name => name.replace(/ \(.*\)/, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '');
