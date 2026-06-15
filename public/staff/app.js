const socket = io();

const ordersList =
    document.getElementById("ordersList");

const startVoiceInputButton =
    document.getElementById(
        "startVoiceInput"
    );

const transcriptionElement =
    document.getElementById(
        "transcription"
    );

const submitVoiceOrderButton =
    document.getElementById(
        "submitVoiceOrder"
    );

let recognizedText = "";

const SpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

const recognition =
    new SpeechRecognition();

recognition.lang = "en-US";
recognition.interimResults = true;

startVoiceInputButton.addEventListener(
    "click",
    () => {

        recognizedText = "";

        transcriptionElement.textContent =
            "Listening...";

        submitVoiceOrderButton.disabled =
            true;

        recognition.start();
    }
);

recognition.onresult = event => {

    recognizedText =
        Array.from(event.results)
            .map(
                result =>
                    result[0].transcript
            )
            .join("");

    transcriptionElement.textContent =
        recognizedText;

    submitVoiceOrderButton.disabled =
        false;
};

submitVoiceOrderButton.addEventListener(
    "click",
    async () => {

        if (!recognizedText) return;

        try {

            const response =
                await fetch(
                    "/api/place_order",
                    {
                        method: "POST",
                        headers: {
                            "Content-Type":
                                "application/json"
                        },
                        body: JSON.stringify({
                            items: [
                                {
                                    name:
                                        recognizedText.toLowerCase(),
                                    quantity: 1
                                }
                            ],
                            type: "Voice"
                        })
                    }
                );

            const result =
                await response.json();

            alert(
                `Voice Order Created: ${result.orderId}`
            );

            transcriptionElement.textContent =
                "Ready";

        } catch (err) {

            console.error(err);
        }
    }
);

async function fetchOrders() {

    const response =
        await fetch("/api/orders");

    const orders =
        await response.json();

    ordersList.innerHTML = "";

    orders.forEach(
        addOrderToDashboard
    );
}

function addOrderToDashboard(order) {

    const itemsText =
        order.items
            .map(
                item =>
                    `${item.name} (${item.quantity})`
            )
            .join(", ");

    const li =
        document.createElement("li");

    li.id = order.id;

    li.innerHTML = `
        <strong>${order.id}</strong>
        <br>
        Items: ${itemsText}
        <br>
        Type: ${order.type}
        <br>
        Status: ${order.status}
        <br><br>

        <button onclick="updateOrderStatus('${order.id}','Completed')">
            Complete
        </button>
    `;

    ordersList.appendChild(li);
}

async function updateOrderStatus(
    orderId,
    status
) {

    await fetch(
        `/api/update_order/${orderId}`,
        {
            method: "POST",
            headers: {
                "Content-Type":
                    "application/json"
            },
            body: JSON.stringify({
                status
            })
        }
    );
}

window.updateOrderStatus =
    updateOrderStatus;

socket.on(
    "newOrder",
    addOrderToDashboard
);

socket.on(
    "orderUpdated",
    updatedOrder => {

        const existing =
            document.getElementById(
                updatedOrder.id
            );

        if (!existing) return;

        const itemsText =
            updatedOrder.items
                .map(
                    item =>
                        `${item.name} (${item.quantity})`
                )
                .join(", ");

        existing.innerHTML = `
            <strong>${updatedOrder.id}</strong>
            <br>
            Items: ${itemsText}
            <br>
            Type: ${updatedOrder.type}
            <br>
            Status: ${updatedOrder.status}
        `;
    }
);

async function loadInventory() {

    const response =
        await fetch(
            "/api/inventory"
        );

    const inventory =
        await response.json();

    const inventoryBody =
        document.getElementById(
            "inventoryBody"
        );

    inventoryBody.innerHTML = "";

    Object.entries(inventory)
        .forEach(
            ([item, quantity]) => {

                const row =
                    document.createElement(
                        "tr"
                    );

                row.innerHTML = `
                    <td>${item}</td>
                    <td>${quantity}</td>
                `;

                inventoryBody.appendChild(
                    row
                );
            }
        );
}

socket.on(
    "inventoryUpdated",
    loadInventory
);

document
    .getElementById("stock-form")
    .addEventListener(
        "submit",
        async e => {

            e.preventDefault();

            const item =
                document.getElementById(
                    "item"
                ).value;

            const quantity =
                Number(
                    document.getElementById(
                        "quantity"
                    ).value
                );

            const response =
                await fetch(
                    "/api/update-stock",
                    {
                        method: "POST",
                        headers: {
                            "Content-Type":
                                "application/json"
                        },
                        body: JSON.stringify({
                            item,
                            quantity
                        })
                    }
                );

            const result =
                await response.json();

            alert(result.message);

            loadInventory();
        }
    );

fetchOrders();
loadInventory();