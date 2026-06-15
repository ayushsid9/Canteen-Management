const socket = io();

const orderForm = document.getElementById("orderForm");
const ordersList = document.getElementById("ordersList");

orderForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const itemName =
        document.getElementById("items").value.trim();

    const type =
        document.getElementById("type").value;

    if (!itemName) {
        alert("Please enter an item.");
        return;
    }

    const orderData = {
        items: [
            {
                name: itemName.toLowerCase(),
                quantity: 1
            }
        ],
        type
    };

    try {
        const response = await fetch(
            "/api/place_order",
            {
                method: "POST",
                headers: {
                    "Content-Type":
                        "application/json"
                },
                body: JSON.stringify(orderData)
            }
        );

        const result =
            await response.json();

        if (!response.ok) {
            alert(
                result.error ||
                "Failed to place order"
            );
            return;
        }

        alert(
            `Order placed successfully!\nOrder ID: ${result.orderId}`
        );

        orderForm.reset();

    } catch (err) {

        console.error(err);

        alert(
            "Server unavailable. Please try again."
        );
    }
});

socket.on("newOrder", (order) => {

    const li =
        document.createElement("li");

    li.id = order.id;

    const itemsText =
        order.items
            .map(item =>
                `${item.name} (${item.quantity})`
            )
            .join(", ");

    li.innerHTML = `
        <strong>${order.id}</strong>
        <br>
        Items: ${itemsText}
        <br>
        Type: ${order.type}
        <br>
        Status: ${order.status}
    `;

    ordersList.appendChild(li);

});

socket.on(
    "orderUpdated",
    (order) => {

        const existingOrder =
            document.getElementById(
                order.id
            );

        if (!existingOrder) return;

        const itemsText =
            order.items
                .map(item =>
                    `${item.name} (${item.quantity})`
                )
                .join(", ");

        existingOrder.innerHTML = `
            <strong>${order.id}</strong>
            <br>
            Items: ${itemsText}
            <br>
            Type: ${order.type}
            <br>
            Status: ${order.status}
        `;
    }
);