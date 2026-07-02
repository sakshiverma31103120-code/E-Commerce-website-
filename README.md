# Online Hub - Premium E-Commerce Platform

Online Hub is a production-ready, frontend-only e-commerce application designed with a premium, Apple-inspired aesthetic. It features a complete shopping lifecycle, advanced user authentication, interactive dashboards, and comprehensive state management entirely via Local Storage.

## ✨ Features

- **Modern Premium UI**: Clean layout featuring white, light grey, and black themes, glassmorphism, smooth animations, and high-quality typography.
- **Complete Shopping Flow**: Browse products, filter by category/price, view product details, add to cart, and checkout.
- **Cart & Checkout**: Real-time tax and shipping calculations, coupon code validation, and a simulated payment gateway (Razorpay, Cards, UPI).
- **Authentication**: Login, Signup, and Forgot Password flows with form validation, password strength meters, and OTP simulation.
- **Advanced User Dashboard**: Manage profile, view animated order tracking timelines, manage saved addresses, and access wishlist items.
- **Comprehensive Admin Dashboard**: A Single Page Application (SPA) admin panel for managing products (CRUD), updating order statuses, blocking/unblocking users, managing inventory, validating coupons, and viewing simulated analytics.
- **State Management**: A robust `store.js` engine that manages all application state locally, enabling a fully functional frontend without a backend server.
- **Performance & SEO**: Implements lazy loading, semantic HTML, ARIA labels for accessibility, and optimized assets.

## 📂 Architecture & Folder Structure

The project strictly follows a modular, scalable architecture using Vanilla technologies (HTML, CSS, JS).

```text
/
├── index.html                # Main Home Page
├── README.md                 # Project Documentation
├── assets/
│   ├── css/                  # Modular CSS files
│   │   ├── variables.css     # Global design tokens
│   │   ├── base.css          # Typography & Resets
│   │   ├── components.css    # Buttons, Forms, Cards
│   │   ├── admin.css         # Admin dashboard styles
│   │   └── ...
│   ├── js/                   # Vanilla JavaScript modules
│   │   ├── store.js          # Core Local Storage database engine
│   │   ├── data.js           # Seed data (products, mock users)
│   │   ├── ui.js             # Shared UI utilities (toasts, modals)
│   │   ├── app.js            # Main storefront logic
│   │   ├── admin.js          # Admin panel SPA logic
│   │   └── ...
│   └── images/               # Optimized image assets
└── pages/                    # Subpages
    ├── shop.html             # Product listing
    ├── cart.html             # Shopping cart
    ├── checkout.html         # Payment flow
    ├── login.html            # Auth pages
    ├── dashboard.html        # User dashboard
    └── admin.html            # Admin dashboard
```

## 🚀 Installation & Usage

Because Online Hub operates entirely on the frontend, installation is incredibly simple.

1. **Clone the repository:**
   ```bash
   git clone https://github.com/your-username/online-hub.git
   ```
2. **Navigate to the directory:**
   ```bash
   cd online-hub
   ```
3. **Run the application:**
   You can run this project using any local web server. 
   - *Using VS Code*: Install the "Live Server" extension, right-click `index.html`, and select "Open with Live Server".
   - *Using Python*: Run `python -m http.server 8000` and visit `http://localhost:8000` in your browser.

## 🔒 Security & Data

- **Local Storage**: All data (users, products, orders, coupons, reviews) is securely sandboxed in the browser's Local Storage.
- **Form Validation**: Strict client-side validation prevents XSS and malformed data entry.
- **Route Protection**: Unauthenticated users trying to access `dashboard.html` are automatically redirected to `login.html`.

## 🌐 Deployment

This project is deployment-ready for static hosting platforms.

**Deploying to Vercel/Netlify:**
1. Connect your GitHub repository.
2. Ensure the build command is empty (as it's static HTML/CSS/JS).
3. Ensure the publish directory is the root (`/`).
4. Deploy.

**Deploying to GitHub Pages:**
1. Go to repository Settings > Pages.
2. Select the `main` branch as the source.
3. Save and wait for the deployment to finish.

## 🔮 Future Enhancements

While currently a frontend-only showcase, this project is architecturally ready to be connected to a backend:
- **Backend API Integration**: Replace the `Store.get` and `Store.set` methods in `store.js` with `fetch()` calls to a Node.js/Express or Python/Django backend.
- **Database**: Migrate from Local Storage to MongoDB or PostgreSQL.
- **Real Payments**: Replace the frontend Razorpay simulation with the actual Razorpay or Stripe SDK.
