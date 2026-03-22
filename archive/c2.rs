use std::time::{Duration, Instant};
use rusb::{Context, Device, DeviceHandle, UsbContext};
use std::thread;
use std::error::Error;

#[derive(Debug, Clone, Copy)]
#[repr(u8)]
pub enum CSAFECommand {
    // Public Short Commands
    GetStatus = 0x80,
    Reset = 0x81,
    GoIdle = 0x82,
    GoHaveId = 0x83,
    GoInUse = 0x85,
    GoFinished = 0x86,
    GoReady = 0x87,
    BadId = 0x88,
    GetVersion = 0x91,
    GetId = 0x92,
    GetUnits = 0x93,
    GetSerial = 0x94,

    // Public Long Commands
    SetWork = 0x20,
    SetHorizontal = 0x21,
    SetCalories = 0x23,
    SetProgram = 0x24,
    SetPower = 0x34,

    // C2 Proprietary Commands
    SetUserCfg1 = 0x1A,
    SetPMCfg = 0x76,
    SetPMData = 0x77,
    GetPMCfg = 0x7E,
    GetPMData = 0x7F,
}

#[derive(Debug, Clone, Copy)]
#[repr(u8)]
pub enum CSAFEFlag {
    StandardFrameStart = 0xF1,
    ExtendedFrameStart = 0xF0,
    StopFrame = 0xF2,
    ByteStuffing = 0xF3,
}

pub struct C2PerformanceMonitor {
    device_handle: Option<DeviceHandle<Context>>,
    interface: u8,
    endpoint_out: u8,
    endpoint_in: u8,
    report_id: u8,
    timeout: Duration,
}

impl C2PerformanceMonitor {
    pub fn new() -> Self {
        C2PerformanceMonitor {
            device_handle: None,
            interface: 0,
            endpoint_out: 0x04,
            endpoint_in: 0x83,
            report_id: 0x02,
            timeout: Duration::from_millis(1000),
        }
    }

    pub fn connect(&mut self) -> Result<(), Box<dyn Error>> {
        let context = Context::new()?;
        
        // Try to find PM5, PM4, or PM3
        let devices = context.devices()?;
        
        for device in devices.iter() {
            let device_desc = device.device_descriptor()?;
            
            if device_desc.vendor_id() == 0x17A4 {
                match device_desc.product_id() {
                    0x0001 | 0x0002 | 0x0003 => {
                        let mut handle = device.open()?;
                        
                        // Detach kernel driver if active
                        if handle.kernel_driver_active(self.interface)? {
                            handle.detach_kernel_driver(self.interface)?;
                        }
                        
                        handle.claim_interface(self.interface)?;
                        self.device_handle = Some(handle);
                        
                        println!("Connected to PM");
                        return Ok(());
                    }
                    _ => continue,
                }
            }
        }
        
        Err("No compatible Performance Monitor found".into())
    }

    fn byte_stuffing(&self, data: &[u8]) -> Vec<u8> {
        let mut result = Vec::new();
        
        for &byte in data {
            match byte {
                0xF0 | 0xF1 | 0xF2 | 0xF3 => {
                    result.push(CSAFEFlag::ByteStuffing as u8);
                    result.push(byte & 0x0F);
                }
                _ => result.push(byte),
            }
        }
        
        result
    }

    fn calculate_checksum(&self, data: &[u8]) -> u8 {
        data.iter().fold(0u8, |acc, &byte| acc ^ byte)
    }

    pub fn send_command(&self, command: CSAFECommand, data: &[u8]) -> Result<Vec<u8>, Box<dyn Error>> {
        let mut frame = vec![CSAFEFlag::StandardFrameStart as u8];
        
        // Add command and data
        if data.is_empty() {
            frame.push(command as u8);
        } else {
            frame.push(command as u8);
            frame.push(data.len() as u8);
            frame.extend_from_slice(data);
        }
        
        // Add checksum and stop frame
        let checksum = self.calculate_checksum(&frame[1..]);
        frame.push(checksum);
        frame.push(CSAFEFlag::StopFrame as u8);
        
        // Prepare USB report
        let mut report = vec![self.report_id];
        report.extend(self.byte_stuffing(&frame));
        
        // Pad to 121 bytes
        while report.len() < 121 {
            report.push(0);
        }
        
        if let Some(handle) = &self.device_handle {
            handle.write_interrupt(
                self.endpoint_out,
                &report,
                self.timeout,
            )?;
            
            // Read response
            let mut response = vec![0u8; 121];
            handle.read_interrupt(
                self.endpoint_in,
                &mut response,
                self.timeout,
            )?;
            
            Ok(response)
        } else {
            Err("Not connected to Performance Monitor".into())
        }
    }

    pub fn disconnect(&mut self) {
        if let Some(handle) = self.device_handle.take() {
            let _ = handle.release_interface(self.interface);
        }
    }
}

impl Drop for C2PerformanceMonitor {
    fn drop(&mut self) {
        self.disconnect();
    }
}

// Example usage
fn main() -> Result<(), Box<dyn Error>> {
    let mut pm = C2PerformanceMonitor::new();
    pm.connect()?;
    
    println!("Getting PM status...");
    let status = pm.send_command(CSAFECommand::GetStatus, &[])?;
    println!("Status response: {:?}", status);
    
    println!("Getting PM version...");
    let version = pm.send_command(CSAFECommand::GetVersion, &[])?;
    println!("Version response: {:?}", version);
    
    Ok(())
}
