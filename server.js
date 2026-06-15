import express from "express";
import http from "http";
import { Server } from "socket.io";
import bodyParser from "body-parser";
import path from "path";
import { fileURLToPath } from "url";

const app = express();
const server = http.createServer(app);
const io = new Server(server);
const PORT = process.env.PORT || 3000;

// =======================
// ES Module __dirname Fix
// =======================

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// =======================
// Middleware
// =======================

app.use(bodyParser.json());
app.use(express.static("public"));

// =======================
// Routes
// =======================

app.get("/", (req, res) => {
  res.redirect("/students");
});

app.get("/students", (req, res) => {
  res.sendFile(
    path.join(
      __dirname,
      "public",
      "student",
      "index.html"
    )
  );
});

app.get("/staff", (req, res) => {
  res.sendFile(
    path.join(
      __dirname,
      "public",
      "staff",
      "index.html"
    )
  );
});

// =======================
// In-Memory Database
// =======================

let orders = [];

let inventory = {
  // Fruits
  apples: 100,
  bananas: 120,
  oranges: 90,
  mangoes: 80,
  grapes: 70,

  // Beverages
  water: 200,
  coke: 150,
  pepsi: 150,
  sprite: 120,
  juice: 100,

  // Snacks
  chips: 180,
  biscuits: 160,
  cookies: 140,
  samosa: 80,
  patties: 60,

  // Fast Food
  burger: 75,
  pizza: 50,
  sandwich: 90,
  noodles: 70,
  pasta: 60,

  // Meals
  fried_rice: 80,
  veg_thali: 50,
  paneer_thali: 40,
  chicken_thali: 35,

  // Desserts
  ice_cream: 100,
  brownie: 40,
  pastry: 50,
  gulab_jamun: 60
};
// =======================
// Get Inventory
// =======================

app.get("/api/inventory", (req, res) => {
  res.json(inventory);
});

// =======================
// Get Orders
// =======================

app.get("/api/orders", (req, res) => {
  res.json(orders);
});

// =======================
// Place Order
// =======================

app.post("/api/place_order", (req, res) => {
  const { items, type } = req.body;

  if (!Array.isArray(items)) {
    return res.status(400).json({
      error: "Items should be an array.",
    });
  }

  // Check stock first

  for (const item of items) {
    const itemName = item.name.toLowerCase();

    if (
      inventory[itemName] != null &&
      inventory[itemName] < item.quantity
    ) {
      return res.status(400).json({
        error: `${itemName} is out of stock`,
      });
    }
  }

  const orderId = `ORD-${Date.now()}`;

  const order = {
    id: orderId,
    items,
    type,
    status: "Pending",
    timestamp: Date.now(),
  };

  // Reduce inventory

  items.forEach((item) => {
    const itemName = item.name.toLowerCase();

    if (inventory[itemName] != null) {
      inventory[itemName] -= item.quantity;
    }
  });

  orders.push(order);

  io.emit("newOrder", order);

  io.emit(
    "inventoryUpdated",
    inventory
  );

  res.json({
    message: "Order placed successfully",
    orderId,
  });
});

// =======================
// Update Order Status
// =======================

app.post(
  "/api/update_order/:orderId",
  (req, res) => {
    const { orderId } = req.params;
    const { status } = req.body;

    const order = orders.find(
      (o) => o.id === orderId
    );

    if (!order) {
      return res.status(404).json({
        error: "Order not found",
      });
    }

    order.status = status;

    io.emit(
      "orderUpdated",
      order
    );

    res.json({
      message:
        "Order updated successfully",
    });
  }
);

// =======================
// Update Stock
// =======================

app.post(
  "/api/update-stock",
  (req, res) => {
    const { item, quantity } =
      req.body;

    if (
      !item ||
      quantity == null ||
      isNaN(quantity)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid input.",
      });
    }

    const itemKey =
      item.toLowerCase();

    if (
      inventory[itemKey] == null
    ) {
      return res.status(404).json({
        success: false,
        message: "Item not found",
      });
    }

    inventory[itemKey] += Number(
      quantity
    );

    io.emit(
      "inventoryUpdated",
      inventory
    );

    res.json({
      success: true,
      message: `Stock updated. New stock: ${inventory[itemKey]}`,
    });
  }
);

// =======================
// Socket.IO
// =======================

io.on(
  "connection",
  (socket) => {
    console.log(
      "User connected:",
      socket.id
    );

    socket.on(
      "chatMessage",
      (data) => {
        io.emit(
          "chatMessage",
          data
        );
      }
    );

    socket.on(
      "disconnect",
      () => {
        console.log(
          "User disconnected:",
          socket.id
        );
      }
    );
  }
);

// =======================
// Start Server
// =======================

server.listen(PORT, () => {
  console.log(
    `Server running at http://localhost:${PORT}`
  );

  console.log(
    `Student Page: http://localhost:${PORT}/students`
  );

  console.log(
    `Staff Page: http://localhost:${PORT}/staff`
  );
});
