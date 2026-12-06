const Order = require("../models/Order");
const User = require("../models/User");
const Notification = require("../models/Notification");
const Product = require("../models/Product");


exports.createOrder = async (req, res) => {
  try {
    const orderData = { ...req.body };

    // Calculate product weights using trusted database values
    let totalWeight = 0;

    const updatedProducts = await Promise.all(
      orderData.products.map(async (item) => {
        const product = await Product.findById(item.productId);

        if (!product) {
          throw new Error(`Product not found: ${item.productId}`);
        }

        // Find the selected colour and size variant
        const selectedColor = product.colors.find(
          (color) =>
            color.colorName === item.color
        );

        if (!selectedColor) {
          throw new Error(
            `Selected colour not found for ${product.name}`
          );
        }

        const selectedSize = selectedColor.sizes.find(
          (size) =>
            size.size === item.size
        );

        if (!selectedSize) {
          throw new Error(
            `Selected size not found for ${product.name}`
          );
        }

        // Weight of one unit in grams
        const unitWeight = Number(selectedSize.weight) || 0;

        // Total weight for this product
        const itemTotalWeight = unitWeight * Number(item.quantity);

        totalWeight += itemTotalWeight;

        return {
          ...item,
          weight: unitWeight,
        };
      })
    );

    // Save calculated weights in the order
    orderData.products = updatedProducts;
    orderData.totalWeight = totalWeight;

    const order = await Order.create(orderData);

    if (order.customerId) {
      await User.findByIdAndUpdate(order.customerId, {
        $push: {
          orders: order._id,
        },
        $set: {
          cart: [],
        },
      });
    }

    // Create an admin notification for this new order
    const notification = await Notification.create({
      title: "New Order Received",
      message: `${order.customerName} placed a new order.`,
      type: "order_created",
      recipientType: "admin",
      orderId: order._id,
      link: `/orders/${order._id}`,
    });

    // Push it in real-time to connected admin panels
    const io = req.app.get("io");

    if (io) {
      io.emit("newOrder", {
        notification,
        order,
      });
    }

    res.status(201).json({
      success: true,
      message: "Order placed successfully",
      order,
    });
  } catch (error) {
    console.log("Create order error:", error);

    res.status(500).json({
      success: false,
      message: error.message || "Order creation failed",
    });
  }
};


exports.getOrders = async (req, res) => {
  try {
    const orders = await Order.find()
      .populate("customerId")
      .populate("products.productId")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      orders,
    });
  } catch (error) {
    console.log("Get orders error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch orders",
    });
  }
};