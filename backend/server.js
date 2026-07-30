const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();

const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const app = express();

app.use(cors());
app.use(express.json());

console.log("Iniciando backend...");

mongoose.connect(process.env.MONGODB_URI)
  .then(() => {
    console.log("Conectado a MongoDB Atlas");
  })
  .catch((error) => {
    console.error("Error conectando a MongoDB:", error.message);
  });

const torneoSchema = new mongoose.Schema({
  nombre_torneo: {
    type: String,
    required: true
  },
  juego: {
    type: String,
    required: true
  },
  modalidad: {
    type: String,
    required: true
  },
  nivel: {
    type: String,
    required: true
  },
  fecha_inicio: {
    type: Date,
    required: true
  },
  fecha_fin: {
    type: Date,
    required: true
  },
  estado: {
    type: String,
    default: "abierto"
  },
  id_admin: {
    type: String,
    default: null
  }
});

const Torneo = mongoose.model("Torneo", torneoSchema, "Torneos");

app.get("/", (req, res) => {
  res.json({ mensaje: "Backend de NexArena funcionando correctamente" });
});

app.get("/api/torneos", async (req, res) => {
  try {
    const torneos = await Torneo.find().sort({ fecha_inicio: 1 });
    res.json(torneos);
  } catch (error) {
    console.error("Error al obtener torneos:", error);
    res.status(500).json({ error: "Error al obtener torneos" });
  }
});

app.post("/api/torneos", async (req, res) => {
  try {
    const nuevoTorneo = new Torneo(req.body);
    const torneoGuardado = await nuevoTorneo.save();
    res.status(201).json(torneoGuardado);
  } catch (error) {
    console.error("Error al crear torneo:", error);
    res.status(500).json({ error: "Error al crear torneo" });
  }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});

const comunidadSchema = new mongoose.Schema({
  nombre: {
    type: String,
    required: true
  },
  descripcion: {
    type: String,
    required: true
  },
  miembros: {
    type: Number,
    default: 0
  },
  usuarios_unidos: {
    type: [String],
    default: []
  }
});

const Comunidad = mongoose.model("Comunidad", comunidadSchema, "Comunidades");

const usuarioSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  password: {
    type: String,
    required: true
  },
  mmr: {
    type: Number,
    default: 1842
  },
  rango: {
    type: String,
    default: "Oro II"
  }
});

const Usuario = mongoose.model("Usuario", usuarioSchema, "Usuarios");

app.get("/api/comunidades", async (req, res) => {
  try {
    const comunidades = await Comunidad.find();
    res.json(comunidades);
  } catch (error) {
    console.error("Error al obtener comunidades:", error);
    res.status(500).json({ error: "Error al obtener comunidades" });
  }
});

app.post("/api/comunidades/unirse", async (req, res) => {
  try {
    const { nombreComunidad, usuario } = req.body;

    if (!nombreComunidad || !usuario) {
      return res.status(400).json({ error: "Faltan datos" });
    }

    const comunidad = await Comunidad.findOne({ nombre: nombreComunidad });

    if (!comunidad) {
      return res.status(404).json({ error: "Comunidad no encontrada" });
    }

    if (!comunidad.usuarios_unidos.includes(usuario)) {
      comunidad.usuarios_unidos.push(usuario);
      comunidad.miembros += 1;
      await comunidad.save();
    }

    res.json({
      mensaje: "Te uniste correctamente",
      comunidad
    });
  } catch (error) {
    console.error("Error al unirse a la comunidad:", error);
    res.status(500).json({ error: "Error al unirse a la comunidad" });
  }
});

app.post("/api/comunidades/salir", async (req, res) => {
  try {
    const { nombreComunidad, usuario } = req.body;

    if (!nombreComunidad || !usuario) {
      return res.status(400).json({ error: "Faltan datos" });
    }

    const comunidad = await Comunidad.findOne({ nombre: nombreComunidad });

    if (!comunidad) {
      return res.status(404).json({ error: "Comunidad no encontrada" });
    }

    const index = comunidad.usuarios_unidos.indexOf(usuario);

    if (index !== -1) {
      comunidad.usuarios_unidos.splice(index, 1);
      if (comunidad.miembros > 0) {
        comunidad.miembros -= 1;
      }
      await comunidad.save();
    }

    res.json({
      mensaje: "Saliste correctamente",
      comunidad
    });
  } catch (error) {
    console.error("Error al salir de la comunidad:", error);
    res.status(500).json({ error: "Error al salir de la comunidad" });
  }
});

const retoSchema = new mongoose.Schema({
  retador: {
    type: String,
    required: true
  },
  retado: {
    type: String,
    required: true
  },
  juego: {
    type: String,
    default: "No definido"
  },
  estado: {
    type: String,
    default: "pendiente"
  },
  fecha: {
    type: Date,
    default: Date.now
  }
});

const Reto = mongoose.model("Reto", retoSchema, "Retos");



app.post("/api/retos", async (req, res) => {
  try {
    const { retador, retado, juego } = req.body;

    if (!retador || !retado) {
      return res.status(400).json({ error: "Faltan datos del reto" });
    }

    const nuevoReto = new Reto({
      retador,
      retado,
      juego: juego || "No definido"
    });

    const retoGuardado = await nuevoReto.save();

    res.status(201).json({
      mensaje: "Reto creado correctamente",
      reto: retoGuardado
    });
  } catch (error) {
    console.error("Error al crear reto:", error);
    res.status(500).json({ error: "Error al crear reto" });
  }
});

app.get("/api/retos", async (req, res) => {
  try {
    const retos = await Reto.find().sort({ fecha: -1 });
    res.json(retos);
  } catch (error) {
    console.error("Error al obtener retos:", error);
    res.status(500).json({ error: "Error al obtener retos" });
  }
});

app.patch("/api/retos/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { estado } = req.body;

    if (!["pendiente", "aceptado", "rechazado"].includes(estado)) {
      return res.status(400).json({ error: "Estado inválido" });
    }

    const retoActualizado = await Reto.findByIdAndUpdate(
      id,
      { estado },
      { new: true }
    );

    if (!retoActualizado) {
      return res.status(404).json({ error: "Reto no encontrado" });
    }

    res.json({
      mensaje: "Estado del reto actualizado",
      reto: retoActualizado
    });
  } catch (error) {
    console.error("Error al actualizar reto:", error);
    res.status(500).json({ error: "Error al actualizar reto" });
  }
});

app.post("/api/auth/register", async (req, res) => {
  try {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ error: "Faltan datos" });
    }

    const existeUsuario = await Usuario.findOne({
      $or: [{ username }, { email }]
    });

    if (existeUsuario) {
      return res.status(400).json({ error: "El usuario o correo ya existe" });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const nuevoUsuario = new Usuario({
      username,
      email,
      password: passwordHash
    });

    await nuevoUsuario.save();

    res.status(201).json({
      mensaje: "Usuario registrado correctamente",
      usuario: {
        id: nuevoUsuario._id,
        username: nuevoUsuario.username,
        email: nuevoUsuario.email
      }
    });
  } catch (error) {
    console.error("Error registrando usuario:", error);
    res.status(500).json({ error: "Error al registrar usuario" });
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ error: "Faltan credenciales" });
    }

    const usuario = await Usuario.findOne({ username });

    if (!usuario) {
      return res.status(404).json({ error: "Usuario no encontrado" });
    }

    const passwordValida = await bcrypt.compare(password, usuario.password);

    if (!passwordValida) {
      return res.status(401).json({ error: "Contraseña incorrecta" });
    }

    const token = jwt.sign(
      {
        id: usuario._id,
        username: usuario.username,
        email: usuario.email
      },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({
      mensaje: "Login correcto",
      token,
      usuario: {
        id: usuario._id,
        username: usuario.username,
        email: usuario.email,
        mmr: usuario.mmr,
        rango: usuario.rango
      }
    });
  } catch (error) {
    console.error("Error en login:", error);
    res.status(500).json({ error: "Error al iniciar sesión" });
  }
});

app.get("/api/auth/me/:username", async (req, res) => {
  try {
    const { username } = req.params;

    const usuario = await Usuario.findOne({ username }).select("-password");

    if (!usuario) {
      return res.status(404).json({ error: "Usuario no encontrado" });
    }

    res.json(usuario);
  } catch (error) {
    console.error("Error obteniendo perfil:", error);
    res.status(500).json({ error: "Error obteniendo perfil" });
  }
});