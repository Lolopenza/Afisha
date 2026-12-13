package dev.anvar.afisha;

import org.springframework.boot.SpringApplication;

public class TestAfishaApplication {

	public static void main(String[] args) {
		SpringApplication.from(AfishaApplication::main).with(TestcontainersConfiguration.class).run(args);
	}

}
