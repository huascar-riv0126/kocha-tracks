package hre.dev.springboot_backend;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.TestPropertySource;

@SpringBootTest
@TestPropertySource(properties = {
    "spring.flyway.enabled=false",
    "spring.jpa.hibernate.ddl-auto=none",
    "jwt.secret=kocha-tracks-context-test-secret-key-with-32-bytes"
})
class SpringbootBackendApplicationTests {

	@Test
	void contextLoads() {
	}

}
