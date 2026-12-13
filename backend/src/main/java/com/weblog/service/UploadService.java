package com.weblog.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;

@Service
public class UploadService {

    private final Path uploadDir;
    private final List<String> allowedExtensions;
    private final long maxSize;

    public UploadService(
            @Value("${upload.dir:./uploads}") String uploadDir,
            @Value("${upload.allowed-extensions:jpg,jpeg,png,gif,webp}") String allowedExtensions,
            @Value("${upload.max-size:5242880}") long maxSize) {
        this.uploadDir = Paths.get(uploadDir).toAbsolutePath().normalize();
        this.allowedExtensions = Arrays.asList(allowedExtensions.split(","));
        this.maxSize = maxSize;
    }

    public String save(MultipartFile file) throws IOException {
        if (file.isEmpty()) {
            throw new IllegalArgumentException("File is empty");
        }

        if (file.getSize() > maxSize) {
            throw new IllegalArgumentException("File size exceeds maximum allowed size of " + (maxSize / 1024 / 1024) + "MB");
        }

        String originalFilename = file.getOriginalFilename();
        if (originalFilename == null) {
            throw new IllegalArgumentException("File has no name");
        }

        String extension = getExtension(originalFilename).toLowerCase();
        if (!allowedExtensions.contains(extension)) {
            throw new IllegalArgumentException("File type not allowed. Allowed types: " + allowedExtensions);
        }

        // Create date-based directory structure: uploads/yyyy/MM/
        String datePath = LocalDate.now().format(DateTimeFormatter.ofPattern("yyyy/MM"));
        Path targetDir = uploadDir.resolve(datePath);
        Files.createDirectories(targetDir);

        // Generate unique filename
        String newFilename = UUID.randomUUID() + "." + extension;
        Path targetPath = targetDir.resolve(newFilename);

        // Save the file
        Files.copy(file.getInputStream(), targetPath, StandardCopyOption.REPLACE_EXISTING);

        // Return URL path (relative to uploads root)
        return "/uploads/" + datePath + "/" + newFilename;
    }

    private String getExtension(String filename) {
        int dotIndex = filename.lastIndexOf('.');
        if (dotIndex < 0 || dotIndex == filename.length() - 1) {
            throw new IllegalArgumentException("File has no extension");
        }
        return filename.substring(dotIndex + 1);
    }
}
