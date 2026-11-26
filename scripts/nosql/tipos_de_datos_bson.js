// Tipos de datos BSON en MongoDB - ejemplos sobre sample_airbnb
// Funciona en mongosh y en un Playground de VS Code.
db = db.getSiblingDB("sample_airbnb");

// 1. Un documento con varios tipos BSON (se inserta en una colección de pruebas)
db.tipos_demo.insertOne({
  name: "Cabaña del Bosque",                           // String
  beds: NumberInt(3),                                  // Int32
  visitas: NumberLong("9007199254740993"),             // Int64
  price: NumberDecimal("150.00"),                      // Decimal128
  rating: 4.7,                                         // Double
  instant_book: true,                                  // Boolean
  first_review: ISODate("2026-01-15T10:30:00Z"),       // Date
  address: { country: "Chile", market: "Santiago" },   // Objeto embebido
  amenities: ["Wifi", "Kitchen", "Free parking"],      // Array
  cancellation_note: null                              // Null
});

// 2. Tipo de cada campo del documento insertado
db.tipos_demo.aggregate([
  { $project: {
      _id: { $type: "$_id" },
      name: { $type: "$name" },
      beds: { $type: "$beds" },
      visitas: { $type: "$visitas" },
      price: { $type: "$price" },
      rating: { $type: "$rating" },
      instant_book: { $type: "$instant_book" },
      first_review: { $type: "$first_review" },
      address: { $type: "$address" },
      amenities: { $type: "$amenities" },
      cancellation_note: { $type: "$cancellation_note" }
  } }
]);

// 3. Tipos reales en listingsAndReviews
db.listingsAndReviews.aggregate([
  { $group: { _id: { $type: "$price" }, cantidad: { $sum: 1 } } }
]);
db.listingsAndReviews.aggregate([
  { $group: { _id: { $type: "$minimum_nights" }, cantidad: { $sum: 1 } } }
]);

// 4. Consultar por tipo con $type
db.listingsAndReviews.find(
  { minimum_nights: { $type: "string" } },
  { name: 1, minimum_nights: 1 }
).limit(5);

// 5. Convertir tipos en un pipeline
db.listingsAndReviews.aggregate([
  { $project: {
      name: 1,
      price_entero: { $toInt: "$price" },
      noches_minimas: { $toInt: "$minimum_nights" }
  } },
  { $limit: 5 }
]);

// 6. Limpieza de la colección de pruebas
db.tipos_demo.drop();
