
const mongoose = require("mongoose");

const sizeSchema = new mongoose.Schema(
  {
    size: {
      type: String,
      required: [true, "Size is required"],
      trim: true,
    },
    stock: {
      type: Number,
      default: 0,
      min: [0, "Stock cannot be negative"],
    },
    price: {
      type: Number,
      default: 0,
      min: [0, "Price cannot be negative"],
    },
    originalPrice: {
      type: Number,
      default: 0,
      min: [0, "Original price cannot be negative"],
    },
    sku: {
      type: String,
      default: "",
      trim: true,
    },
    barcode: {
      type: String,
      default: "",
      trim: true,
    },
  },
  { _id: true }
);

const colorSchema = new mongoose.Schema(
  {
    colorName: {
      type: String,
      required: [true, "Colour name is required"],
      trim: true,
    },
    colorCode: {
      type: String,
      default: "#000000",
      trim: true,
    },
    lowStockThreshold: {
      type: Number,
      default: 5,
      min: [0, "Low-stock threshold cannot be negative"],
    },
    images: [
      {
        type: String,
        trim: true,
      },
    ],
    sizes: {
      type: [sizeSchema],
      default: [],
    },
    // Calculated automatically from this colour's sizes
    // (see calculateProductSummary below).
    totalStock: {
      type: Number,
      default: 0,
      min: 0,
    },
    stockStatus: {
      type: String,
      enum: ["in_stock", "low_stock", "out_of_stock"],
      default: "out_of_stock",
    },
  },
  { _id: true }
);

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Product name is required"],
      trim: true,
      minlength: [2, "Product name is too short"],
      maxlength: [150, "Product name is too long"],
    },
    brand: {
      type: String,
      required: [true, "Brand is required"],
      trim: true,
    },
    category: {
      type: String,
      enum: {
        values: [
          "Men",
          "Women",
          "Kids",
          "Jewellery",
          "Mens-Cosmetics",
          "Womens-Cosmetics",
          "Kids-Cosmetics",
          "New Born",
        ],
        message: "{VALUE} is not a valid category",
      },
      required: [true, "Category is required"],
    },
    subCategory: {
      type: String,
      default: "",
      trim: true,
    },
    jewelleryFor: {
      type: String,
      default: "",
      trim: true,
    },
    description: {
      type: String,
      default: "",
      trim: true,
      maxlength: [
        5000,
        "Description cannot exceed 5000 characters",
      ],
    },
    price: {
      type: Number,
      default: 0,
      min: [0, "Price cannot be negative"],
    },
    originalPrice: {
      type: Number,
      default: 0,
      min: [0, "Original price cannot be negative"],
    },
    minimumPrice: {
      type: Number,
      default: 0,
      min: 0,
      index: true,
    },
    maximumPrice: {
      type: Number,
      default: 0,
      min: 0,
    },
    minimumOriginalPrice: {
      type: Number,
      default: 0,
      min: 0,
    },
    maximumOriginalPrice: {
      type: Number,
      default: 0,
      min: 0,
    },
    featured: {
      type: Boolean,
      default: false,
      index: true,
    },
    banner: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      enum: {
        values: ["active", "draft", "outofstock"],
        message: "{VALUE} is not a valid product status",
      },
      default: "active",
      index: true,
    },
    totalStock: {
      type: Number,
      default: 0,
      min: 0,
      index: true,
    },
    totalColors: {
      type: Number,
      default: 0,
      min: 0,
    },
    lowStockColors: {
      type: Number,
      default: 0,
      min: 0,
    },
    outOfStockColors: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalSizes: {
      type: Number,
      default: 0,
      min: 0,
    },
    soldCount: {
      type: Number,
      default: 0,
      min: 0,
      index: true,
    },
    totalRevenue: {
      type: Number,
      default: 0,
      min: 0,
    },
    views: {
      type: Number,
      default: 0,
      min: 0,
      index: true,
    },
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
      index: true,
    },
    totalReviews: {
      type: Number,
      default: 0,
      min: 0,
    },
    ratingDistribution: {
      1: { type: Number, default: 0, min: 0 },
      2: { type: Number, default: 0, min: 0 },
      3: { type: Number, default: 0, min: 0 },
      4: { type: Number, default: 0, min: 0 },
      5: { type: Number, default: 0, min: 0 },
    },
    brandImage: {
      type: String,
      default: "",
      trim: true,
    },
    colors: {
      type: [colorSchema],
      default: [],
    },
  },
  { timestamps: true }
);

function calculateProductSummary(product) {
  const colors = Array.isArray(product.colors)
    ? product.colors
    : [];

  let totalStock = 0;
  let totalSizes = 0;
  let lowStockColors = 0;
  let outOfStockColors = 0;

  const sellingPrices = [];
  const originalPrices = [];

  colors.forEach((color) => {
    const sizes = Array.isArray(color.sizes)
      ? color.sizes
      : [];

    let colorStock = 0;

    sizes.forEach((size) => {
      totalSizes += 1;

      const stock = Number(size.stock || 0);
      const sellingPrice = Number(size.price || 0);
      const originalPrice = Number(size.originalPrice || 0);

      totalStock += stock > 0 ? stock : 0;
      colorStock += stock > 0 ? stock : 0;

      if (
        Number.isFinite(sellingPrice) &&
        sellingPrice > 0
      ) {
        sellingPrices.push(sellingPrice);
      }

      if (
        Number.isFinite(originalPrice) &&
        originalPrice > 0
      ) {
        originalPrices.push(originalPrice);
      }
    });

    // ---- colour-wise stock status ----
    const parsedThreshold = Number(color.lowStockThreshold);
    const threshold =
      Number.isFinite(parsedThreshold) && parsedThreshold >= 0
        ? parsedThreshold
        : 5;

    color.totalStock = colorStock;

    if (colorStock <= 0) {
      color.stockStatus = "out_of_stock";
      outOfStockColors += 1;
    } else if (colorStock <= threshold) {
      color.stockStatus = "low_stock";
      lowStockColors += 1;
    } else {
      color.stockStatus = "in_stock";
    }
  });

  const fallbackPrice = Number(product.price || 0);
  const fallbackOriginalPrice = Number(
    product.originalPrice || 0
  );

  if (sellingPrices.length === 0 && fallbackPrice > 0) {
    sellingPrices.push(fallbackPrice);
  }

  if (
    originalPrices.length === 0 &&
    fallbackOriginalPrice > 0
  ) {
    originalPrices.push(fallbackOriginalPrice);
  }

  const minimumPrice =
    sellingPrices.length > 0
      ? Math.min(...sellingPrices)
      : 0;

  const maximumPrice =
    sellingPrices.length > 0
      ? Math.max(...sellingPrices)
      : 0;

  const minimumOriginalPrice =
    originalPrices.length > 0
      ? Math.min(...originalPrices)
      : 0;

  const maximumOriginalPrice =
    originalPrices.length > 0
      ? Math.max(...originalPrices)
      : 0;

  product.totalStock = totalStock;
  product.totalColors = colors.length;
  product.lowStockColors = lowStockColors;
  product.outOfStockColors = outOfStockColors;
  product.totalSizes = totalSizes;

  product.minimumPrice = minimumPrice;
  product.maximumPrice = maximumPrice;
  product.minimumOriginalPrice = minimumOriginalPrice;
  product.maximumOriginalPrice = maximumOriginalPrice;

  product.price = minimumPrice;

  product.originalPrice =
    minimumOriginalPrice > 0
      ? minimumOriginalPrice
      : maximumOriginalPrice;

  if (product.status !== "draft") {
    product.status =
      totalStock > 0 ? "active" : "outofstock";
  }

  return product;
}

productSchema.pre("save", function () {
  calculateProductSummary(this);
});

productSchema.pre("validate", function () {
  calculateProductSummary(this);
});

productSchema.pre("insertMany", function (documents) {
  documents.forEach((document) => {
    calculateProductSummary(document);
  });
});

productSchema.index({
  name: "text",
  brand: "text",
  category: "text",
  subCategory: "text",
  description: "text",
});

productSchema.index({
  category: 1,
  subCategory: 1,
  brand: 1,
  createdAt: -1,
});

productSchema.index({
  category: 1,
  minimumPrice: 1,
  totalStock: 1,
});

productSchema.index({
  averageRating: -1,
  totalReviews: -1,
});

module.exports = mongoose.model("Product", productSchema);