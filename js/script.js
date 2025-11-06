let carrinho = [];
let map, lojaMarker, rotaLayer;

// Coordenadas fixas da loja (exemplo - Aracaju)
const lojaCoords = [-10.996931, -37.083857];

function onLoad() {
    getProduct();

    // Configura o mapa
    map = L.map('map').setView(lojaCoords, 13);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap'
    }).addTo(map);

    // Marcador da loja
    lojaMarker = L.marker(lojaCoords).addTo(map)
        .bindPopup("<b>Mercadinho do Pietro!</b><br>Bem-vindo!")
        .openPopup();

    // Círculo de entrega
    L.circle(lojaCoords, {
        color: 'red',
        fillColor: '#f03',
        fillOpacity: 0.3,
        radius: 800
    }).addTo(map);

    // Botão de entrega
    const entregaBtn = document.createElement("button");
    entregaBtn.textContent = "Fazer Entrega";
    entregaBtn.style.margin = "10px";
    entregaBtn.onclick = calcularRota;
    document.querySelector(".carrinho").appendChild(entregaBtn);
}

// Cria um produto na loja
function loja(info) {
    const body = document.querySelector(".loja");
    const div_prod = document.createElement("div");
    div_prod.className = "prod";

    const img = document.createElement("img");
    img.src = info.image;
    img.alt = info.title;

    const details = document.createElement("div");
    details.className = "prod-details";
    details.innerHTML = `<h3>${info.title}</h3><p>R$${info.price}</p>`;

    const btnAdd = document.createElement("button");
    btnAdd.textContent = "Adicionar ao carrinho";

    btnAdd.addEventListener("click", () => {
        if (!carrinho.includes(info)) {
            carrinho.push(info);
            atualizarCarrinho();
        } else {
            alert("Produto já está no carrinho!");
        }
    });

    div_prod.append(img, details, btnAdd);
    body.appendChild(div_prod);
}

// Atualiza a lista do carrinho
function atualizarCarrinho() {
    const lista = document.getElementById("listaCarrinho");
    lista.innerHTML = "";

    carrinho.forEach((produto, index) => {
        const li = document.createElement("li");
        li.innerHTML = `${produto.title} - R$${produto.price.toFixed(2)} 
            <button onclick="removerItem(${index})">Remover</button>`;
        lista.appendChild(li);
    });
}

// Remove item do carrinho
function removerItem(index) {
    carrinho.splice(index, 1);
    atualizarCarrinho();
}

// Busca produtos de API fake
async function getProduct() {
    const informacao = await fetch("https://fakestoreapi.com/products")
        .then(res => res.json());

    for (let i = 0; i < 10; i++) {
        loja(informacao[i]);
    }
}

// Calcula a rota da loja até o cliente
function calcularRota() {
    if (carrinho.length === 0) {
        alert("Adicione produtos ao carrinho antes de fazer a entrega!");
        return;
    }

    if (!navigator.geolocation) {
        alert("Seu navegador não suporta geolocalização.");
        return;
    }

    navigator.geolocation.getCurrentPosition(async (pos) => {
        const destino = [pos.coords.latitude, pos.coords.longitude];

        // Remove rota anterior, se existir
        if (rotaLayer) map.removeLayer(rotaLayer);

        // Monta URL da API OSRM (rota de carro)
        const url = `https://router.project-osrm.org/route/v1/driving/${lojaCoords[1]},${lojaCoords[0]};${destino[1]},${destino[0]}?geometries=geojson&overview=full`;

        const data = await fetch(url).then(r => r.json());

        if (data.routes && data.routes.length > 0) {
            const rota = data.routes[0];
            rotaLayer = L.geoJSON(rota.geometry, { color: 'blue', weight: 5 }).addTo(map);

            // Marcador do cliente
            L.marker(destino).addTo(map)
                .bindPopup("Destino do Cliente").openPopup();

            // Mostra distância e tempo
            const distancia = (rota.distance / 1000).toFixed(2);
            const duracao = Math.round(rota.duration / 60);
            alert(`📦 Rota calculada!\nDistância: ${distancia} km\nTempo estimado: ${duracao} min`);

            // Ajusta o zoom
            map.fitBounds(rotaLayer.getBounds());
        } else {
            alert("Não foi possível calcular a rota.");
        }
    }, (err) => {
        alert("Erro ao obter localização: " + err.message);
    });
}