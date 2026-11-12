package com.StartIot.StartIot.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.Instant;

@Entity
@Getter
@Setter
public class Usuario {
    public static final String ADMIN = "ADMIN";
    public static final String CLIENTE = "CLIENTE";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String nombre;
    private String apellido;
    private String correo;
    @JsonIgnore
    private String contrasena;
    private String telefono;
    private String rol = CLIENTE;
    @Column(insertable = false, updatable = false)
    private Instant creadoEn;
}
